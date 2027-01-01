// Audio for Hebrew forms.
//
// 1. If public/audio/manifest.json maps the pointed form (NFC) to a file, play
//    that file from public/audio/.
// 2. Otherwise use the browser's speech synthesis with a Hebrew (he-IL) voice.
//
// A sound added with addSounds (a recording that isn't of Hebrew text, like a
// vowel on its own) plays its file, with no speech to fall back on.
//
// Chrome pitfalls handled here:
// - An utterance that nothing references can be garbage-collected mid-queue;
//   its events never fire and the synthesis queue hangs. We keep every live
//   utterance in `live` until it ends or errors.
// - speak() issued immediately after cancel() can be silently dropped. After a
//   cancel we wait briefly before speaking, and a watchdog resets the queue and
//   retries once if the utterance never starts.
// - A Hebrew voice can be listed but unusable (not fully downloaded, say): each
//   utterance then errors, or ends without starting, at once. We record that in
//   `failed` so the app can say so, and a speakEach run stops rather than
//   lighting up every letter in silence.

import { nfc } from '../engine/hebrew';

export interface SpeechLogEntry {
  t: number;
  type: 'request' | 'file' | 'tts' | 'start' | 'end' | 'error' | 'watchdog' | 'unavailable';
  text: string;
  detail?: string;
}

const AFTER_CANCEL_DELAY_MS = 150;
/** The pause between one text and the next in speakEach. */
const SEQUENCE_GAP_MS = 350;
const WATCHDOG_MS = 2500;
const VOICE_POLL_MS = 250;
const VOICE_POLL_LIMIT = 20;
/**
 * An utterance that ends without starting this soon after it was spoken made no
 * sound: even a one-letter name takes longer to say. (Some engines skip the start
 * event; their ends come later, after the audio.)
 */
const SILENT_END_MS = 250;
/** Errors that say nothing about whether the voice works: a cancel, or speech without a click first. */
const NOT_A_FAILURE = new Set(['interrupted', 'canceled', 'not-allowed']);

function isHebrewVoice(v: SpeechSynthesisVoice): boolean {
  const lang = v.lang.toLowerCase().replace('_', '-');
  return lang.startsWith('he') || lang.startsWith('iw');
}

export class Speaker {
  rate = 0.8;
  /** True after speech failed to start even after a retry; cleared when speech starts again. */
  stalled = false;
  /** The error from the last utterance that failed to play (not one that was cancelled); cleared when speech starts again. */
  failed: string | null = null;
  /**
   * How many times speech has failed or stalled. `failed` and `stalled` hold on
   * until speech next starts; this tells whether a failure happened since a
   * given moment, so an old one doesn't count against what plays now.
   */
  failures = 0;
  readonly log: SpeechLogEntry[] = [];

  private synth: SpeechSynthesis | null =
    typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis : null;
  private voice: SpeechSynthesisVoice | null = null;
  /** The last Hebrew voice picked, kept while the list is empty. */
  private lastVoiceURI: string | null = null;
  private manifest = new Map<string, string>();
  /** Recordings by key (addSounds): no speech synthesis for these. */
  private sounds = new Map<string, string>();
  private listeners = new Set<() => void>();
  private live = new Set<SpeechSynthesisUtterance>();
  private audio: HTMLAudioElement | null = null;
  private timers = new Set<ReturnType<typeof setTimeout>>();
  private generation = 0;
  /** Ends the speakEach run or speakTimed text that is playing, if there is one. */
  private sequenceEnd: (() => void) | null = null;
  private version = 0;
  private searching = true;

  init(): void {
    if (this.synth) {
      const synth = this.synth;
      this.loadVoices();
      synth.addEventListener('voiceschanged', () => this.loadVoices());
      // Some browsers never fire voiceschanged; poll for a few seconds.
      let polls = 0;
      const poll = setInterval(() => {
        if (this.voice || ++polls > VOICE_POLL_LIMIT) {
          clearInterval(poll);
          this.doneSearching();
        } else this.loadVoices();
      }, VOICE_POLL_MS);
    } else this.doneSearching();
    fetch(`${import.meta.env.BASE_URL}audio/manifest.json`)
      .then((r) => (r.ok ? r.json() : {}))
      .then((json: Record<string, string>) => {
        for (const [form, file] of Object.entries(json)) this.manifest.set(nfc(form), file);
        this.notify();
      })
      .catch(() => {
        // no manifest: speech synthesis only
      });
  }

  /** For useSyncExternalStore. */
  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  getVersion = (): number => this.version;

  get voiceName(): string | null {
    return this.voice ? `${this.voice.name} (${this.voice.lang})` : null;
  }

  get hasVoice(): boolean {
    return this.voice !== null;
  }

  /** True once voice loading has finished without finding a Hebrew voice (not while it is still looking). */
  get noVoice(): boolean {
    return !this.searching && this.voice === null;
  }

  hasFile(text: string): boolean {
    return this.manifest.has(nfc(text)) || this.sounds.has(text);
  }

  /** Recordings to play by key (file paths in public/audio/), for sounds that aren't Hebrew text. */
  addSounds(files: Record<string, string>): void {
    for (const [key, file] of Object.entries(files)) this.sounds.set(key, file);
    this.notify();
  }

  canPlay(text: string): boolean {
    return this.hasFile(text) || this.hasVoice;
  }

  speak(text: string): void {
    this.endSequence();
    this.say(text);
  }

  /**
   * Say each text in turn, with a short pause between. `onStep` gets the index of
   * the one being said, then null once the last has ended, or as soon as anything
   * else is spoken or stop() is called. `gapMs` is the pause: shorter for words
   * read in a row, as a phrase.
   */
  speakEach(texts: string[], onStep: (index: number | null) => void, gapMs = SEQUENCE_GAP_MS): void {
    this.endSequence();
    let ended = false;
    const end = () => {
      if (ended) return;
      ended = true;
      if (this.sequenceEnd === end) this.sequenceEnd = null;
      onStep(null);
    };
    this.sequenceEnd = end;
    const step = (i: number) => {
      if (ended) return;
      if (i >= texts.length) return end();
      onStep(i);
      const failuresBefore = this.failures;
      // If this text stalled or failed (see speakTts), the rest would only do the same.
      this.say(texts[i], () => this.later(gapMs, () => (this.failures !== failuresBefore ? end() : step(i + 1))));
    };
    step(0);
  }

  /**
   * speakEach with no sound, for when there's nothing to say the texts with:
   * `onStep` gets each index in turn, `gapMs` apart, then null, at once if
   * anything is spoken or stop() is called.
   */
  passBy(count: number, onStep: (index: number | null) => void, gapMs: number): void {
    this.endSequence();
    this.halt();
    let ended = false;
    const end = () => {
      if (ended) return;
      ended = true;
      if (this.sequenceEnd === end) this.sequenceEnd = null;
      onStep(null);
    };
    this.sequenceEnd = end;
    const step = (i: number) => {
      if (ended) return;
      if (i >= count) return end();
      onStep(i);
      this.later(gapMs, () => step(i + 1));
    };
    step(0);
  }

  /**
   * Say a text, following its recording: `onTime` gets how far into it playback
   * is, in seconds, every frame and at its very end, then null once it has ended, stopped part way or
   * anything else is played. Speech synthesis has no such time, so it only gets
   * the null, at once, also when it takes over from a file that won't play. With
   * `onFileFail`, a file that won't play calls that instead, and nothing is spoken.
   * `startAt`: how far into the recording to start, in seconds.
   */
  speakTimed(text: string, onTime: (seconds: number | null) => void, onFileFail?: () => void, startAt = 0): void {
    this.endSequence();
    let ended = false;
    const end = () => {
      if (ended) return;
      ended = true;
      if (this.sequenceEnd === end) this.sequenceEnd = null;
      onTime(null);
    };
    this.sequenceEnd = end;
    let audio: HTMLAudioElement | null = null;
    this.say(
      text,
      () => {
        // Frames can be far enough apart to miss the last of it, which would look the same as being cut short.
        if (!ended && audio?.ended) onTime(audio.currentTime);
        end();
      },
      onFileFail &&
        (() => {
          ended = true;
          if (this.sequenceEnd === end) this.sequenceEnd = null;
          onFileFail();
        }),
    );
    audio = this.audio;
    const playing = audio;
    // It can only be moved along once its length is known, which is before any of it is heard.
    let moved = startAt === 0;
    playing?.addEventListener('loadedmetadata', () => {
      if (moved) return;
      moved = true;
      playing.currentTime = startAt;
    });
    const time = () => (moved ? playing!.currentTime : startAt);
    // In a tab that's out of sight no frames come, but the recording plays on and still says how far it is.
    playing?.addEventListener('timeupdate', () => {
      if (!ended && this.audio === playing && !playing.paused) onTime(time());
    });
    // One the browser won't play is never anything but paused, and is about to say it failed: that isn't being paused.
    let begun = false;
    const tick = () => {
      if (ended) return;
      begun ||= !!playing && !playing.paused;
      // Paused from outside the app (a phone call, a media key): no `ended` is coming.
      if (!playing || this.audio !== playing || (begun && playing.paused && !playing.ended)) return end();
      onTime(time());
      requestAnimationFrame(tick);
    };
    tick();
  }

  /** Stop whatever is playing. Returns true if something was cancelled. */
  stop(): boolean {
    this.endSequence();
    return this.halt();
  }

  private endSequence(): void {
    const end = this.sequenceEnd;
    this.sequenceEnd = null;
    end?.();
  }

  /** Say one text, cancelling whatever was playing. `onEnd` runs once when it has ended, failed or couldn't play, unless something else was played first. `onFileFail` runs in place of speech when its file won't play. */
  private say(text: string, onEnd?: () => void, onFileFail?: () => void): void {
    const key = nfc(text);
    const wasBusy = this.halt();
    const gen = this.generation;
    let finished = false;
    const finish = () => {
      if (finished || gen !== this.generation) return;
      finished = true;
      onEnd?.();
    };
    this.record('request', key);
    const sound = this.sounds.get(text);
    const file = sound ?? this.manifest.get(key);
    if (file) this.playFile(file, key, gen, wasBusy, finish, !sound, onFileFail);
    else this.speakTts(key, gen, wasBusy, 0, finish);
  }

  /** Cancel the audio or speech that is playing. Returns true if something was. */
  private halt(): boolean {
    this.generation++;
    for (const t of this.timers) clearTimeout(t);
    this.timers.clear();
    let busy = false;
    if (this.audio) {
      this.audio.pause();
      this.audio = null;
      busy = true;
    }
    if (this.synth && (this.synth.speaking || this.synth.pending || this.live.size > 0)) {
      this.synth.cancel();
      busy = true;
    }
    return busy;
  }

  /** `speakable`: whether `text` can be spoken instead if the file fails. `onFileFail`: what to do then, instead of either. */
  private playFile(file: string, text: string, gen: number, wasBusy: boolean, finish: () => void, speakable = true, onFileFail?: () => void): void {
    this.record('file', text, file);
    const audio = new Audio(`${import.meta.env.BASE_URL}audio/${file}`);
    this.audio = audio;
    let fellBack = false;
    // A file that fails can report it twice (its error event and play()'s rejection): fall back once.
    const fallback = (why: string) => {
      if (fellBack || gen !== this.generation) return;
      fellBack = true;
      this.audio = null;
      if (onFileFail) {
        this.record('error', text, `audio file failed (${why})`);
        onFileFail();
        return;
      }
      if (!speakable) {
        this.record('error', text, `audio file failed (${why})`);
        finish();
        return;
      }
      this.record('error', text, `audio file failed (${why}); using speech synthesis`);
      this.speakTts(text, gen, wasBusy, 0, finish);
    };
    audio.addEventListener('playing', () => {
      this.record('start', text, file);
      // Audio is playing after all: a voice failure no longer stops anything.
      this.setStalled(false);
      this.setFailed(null);
    });
    audio.addEventListener('ended', () => {
      this.record('end', text, file);
      if (this.audio === audio) this.audio = null;
      finish();
    });
    audio.addEventListener('error', () => fallback('load error'));
    audio.play().catch((e: unknown) => fallback(String(e)));
  }

  private speakTts(text: string, gen: number, afterCancel: boolean, attempt: number, finish: () => void): void {
    const synth = this.synth;
    const voice = this.voice;
    if (!synth || !voice) {
      this.record('unavailable', text, 'no Hebrew voice');
      finish();
      return;
    }
    const go = () => {
      if (gen !== this.generation) return;
      const u = new SpeechSynthesisUtterance(text);
      u.voice = voice;
      u.lang = voice.lang;
      u.rate = this.rate;
      this.live.add(u);
      let started = false;
      let spokenAt = 0;
      /** Given up on by the watchdog: its cancel's error event isn't this text failing. */
      let abandoned = false;
      const watchdog = this.later(WATCHDOG_MS, () => {
        if (started || gen !== this.generation) return;
        this.record('watchdog', text, `no start after ${WATCHDOG_MS}ms (attempt ${attempt + 1})`);
        abandoned = true;
        this.live.delete(u);
        synth.cancel();
        if (attempt < 1) this.speakTts(text, gen, true, attempt + 1, finish);
        else {
          this.setStalled(true);
          finish();
        }
      });
      u.onstart = () => {
        started = true;
        this.setStalled(false);
        this.setFailed(null);
        this.record('start', text);
      };
      u.onend = () => {
        this.live.delete(u);
        this.clear(watchdog);
        // Ended by our own cancel (something else was played): not this text failing.
        if (abandoned || gen !== this.generation) return this.record('end', text, 'cancelled');
        const silent = !started && Date.now() - spokenAt < SILENT_END_MS;
        this.record('end', text, silent ? 'ended without starting' : undefined);
        if (silent) {
          // Chrome can drop a speak() and end it at once, and an engine can end early
          // without a start event: try once more before calling the voice broken.
          // Right away, not after the post-cancel pause: nothing was cancelled, and a
          // delay would lose the tap iOS Safari needs.
          if (attempt < 1) return this.speakTts(text, gen, false, attempt + 1, finish);
          this.setFailed('ended without starting');
        }
        finish();
      };
      u.onerror = (e) => {
        this.live.delete(u);
        this.clear(watchdog);
        this.record('error', text, e.error);
        if (abandoned || gen !== this.generation) return;
        if (!NOT_A_FAILURE.has(e.error)) this.setFailed(e.error);
        finish();
      };
      if (synth.paused) synth.resume();
      this.record('tts', text, attempt ? `retry ${attempt}` : undefined);
      spokenAt = Date.now();
      synth.speak(u);
    };
    // Speak synchronously when idle (keeps the user-gesture context that iOS
    // Safari requires); after a cancel, give Chrome a moment first.
    if (afterCancel) this.later(AFTER_CANCEL_DELAY_MS, go);
    else go();
  }

  private loadVoices(): void {
    if (!this.synth) return;
    const hebrew = this.synth.getVoices().filter(isHebrewVoice);
    const best =
      hebrew.find((v) => v.lang.replace('_', '-') === 'he-IL' && v.localService) ??
      hebrew.find((v) => v.localService) ??
      hebrew[0] ??
      null;
    if (best?.voiceURI !== this.voice?.voiceURI) {
      this.voice = best;
      // A different voice may well work: let it try. (Not the same one back after
      // the list was briefly empty, as Chrome's can be.)
      if (best && best.voiceURI !== this.lastVoiceURI) {
        this.lastVoiceURI = best.voiceURI;
        this.failed = null;
        this.stalled = false;
      }
      this.notify();
    }
  }

  private doneSearching(): void {
    if (!this.searching) return;
    this.searching = false;
    this.notify();
  }

  private setStalled(stalled: boolean): void {
    if (stalled) this.failures++;
    if (this.stalled === stalled) return;
    this.stalled = stalled;
    this.notify();
  }

  private setFailed(failed: string | null): void {
    if (failed) this.failures++;
    if (this.failed === failed) return;
    this.failed = failed;
    this.notify();
  }

  private later(ms: number, fn: () => void): ReturnType<typeof setTimeout> {
    const t = setTimeout(() => {
      this.timers.delete(t);
      fn();
    }, ms);
    this.timers.add(t);
    return t;
  }

  private clear(t: ReturnType<typeof setTimeout>): void {
    clearTimeout(t);
    this.timers.delete(t);
  }

  private record(type: SpeechLogEntry['type'], text: string, detail?: string): void {
    this.log.push({ t: Date.now(), type, text, detail });
    if (this.log.length > 200) this.log.shift();
  }

  private notify(): void {
    this.version++;
    for (const l of this.listeners) l();
  }
}

export const speaker = new Speaker();
