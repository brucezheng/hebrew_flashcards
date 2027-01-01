import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Speaker } from './speaker';

/** Speech synthesis that says each utterance in 100 ms, and reports a cancel the way browsers do. */
class FakeSynth {
  speaking = false;
  pending = false;
  paused = false;
  said: string[] = [];
  private current: FakeUtterance | null = null;
  speak(u: FakeUtterance) {
    this.current = u;
    this.speaking = true;
    this.said.push(u.text);
    setTimeout(() => {
      if (this.current !== u) return;
      u.onstart?.();
      setTimeout(() => {
        if (this.current !== u) return;
        this.current = null;
        this.speaking = false;
        u.onend?.();
      }, 100);
    }, 0);
  }
  cancel() {
    const u = this.current;
    this.current = null;
    this.speaking = false;
    if (u) setTimeout(() => u.onerror?.({ error: 'canceled' }), 0);
  }
  resume() {}
}

class FakeUtterance {
  voice: unknown;
  lang = '';
  rate = 1;
  onstart?: () => void;
  onend?: () => void;
  onerror?: (e: { error: string }) => void;
  constructor(public text: string) {}
}

function speakerWith(synth: FakeSynth | null) {
  const sp = new Speaker();
  Object.assign(sp, { synth, voice: synth ? { name: 'Test', lang: 'he-IL' } : null });
  return sp;
}

describe('Speaker.speakEach', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal('SpeechSynthesisUtterance', FakeUtterance);
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('says each text in turn, then reports that it has finished', async () => {
    const synth = new FakeSynth();
    const sp = speakerWith(synth);
    const steps: (number | null)[] = [];
    sp.speakEach(['א', 'ב', 'ג'], (i) => steps.push(i));
    await vi.runAllTimersAsync();
    expect(synth.said).toEqual(['א', 'ב', 'ג']);
    expect(steps).toEqual([0, 1, 2, null]);
  });

  it('stops when something else is spoken', async () => {
    const synth = new FakeSynth();
    const sp = speakerWith(synth);
    const steps: (number | null)[] = [];
    sp.speakEach(['א', 'ב', 'ג'], (i) => steps.push(i));
    await vi.advanceTimersByTimeAsync(50);
    sp.speak('ש');
    await vi.runAllTimersAsync();
    expect(steps).toEqual([0, null]);
    expect(synth.said).toEqual(['א', 'ש']);
  });

  it('stops on stop()', async () => {
    const synth = new FakeSynth();
    const sp = speakerWith(synth);
    const steps: (number | null)[] = [];
    sp.speakEach(['א', 'ב'], (i) => steps.push(i));
    await vi.advanceTimersByTimeAsync(50);
    sp.stop();
    await vi.runAllTimersAsync();
    expect(steps).toEqual([0, null]);
    expect(synth.said).toEqual(['א']);
  });

  it('a new run ends the one before it', async () => {
    const synth = new FakeSynth();
    const sp = speakerWith(synth);
    const first: (number | null)[] = [];
    const second: (number | null)[] = [];
    sp.speakEach(['א', 'ב'], (i) => first.push(i));
    sp.speakEach(['ג'], (i) => second.push(i));
    await vi.runAllTimersAsync();
    expect(first).toEqual([0, null]);
    expect(second).toEqual([0, null]);
  });

  it('still finishes with no Hebrew voice', async () => {
    const sp = speakerWith(null);
    const steps: (number | null)[] = [];
    sp.speakEach(['א', 'ב'], (i) => steps.push(i));
    await vi.runAllTimersAsync();
    expect(steps).toEqual([0, 1, null]);
  });

  it('falls back to speech once when an audio file fails both ways', async () => {
    /** An audio file that won't load: its error event fires and play() rejects. */
    class BrokenAudio extends EventTarget {
      pause() {}
      play() {
        setTimeout(() => this.dispatchEvent(new Event('error')), 0);
        return Promise.reject(new Error('NotSupportedError'));
      }
    }
    vi.stubGlobal('Audio', BrokenAudio);
    const synth = new FakeSynth();
    const sp = speakerWith(synth);
    (sp as unknown as { manifest: Map<string, string> }).manifest.set('א', 'alef.mp3');
    const steps: (number | null)[] = [];
    sp.speakEach(['א', 'ב'], (i) => steps.push(i));
    await vi.runAllTimersAsync();
    expect(synth.said).toEqual(['א', 'ב']);
    expect(steps).toEqual([0, 1, null]);
  });

  it('stops, and reports why, when the voice fails every text at once', async () => {
    /** A voice that's listed but can't speak: each utterance errors straight away. */
    class FailingSynth extends FakeSynth {
      speak(u: FakeUtterance) {
        this.said.push(u.text);
        setTimeout(() => u.onerror?.({ error: 'synthesis-failed' }), 0);
      }
    }
    const synth = new FailingSynth();
    const sp = speakerWith(synth);
    const steps: (number | null)[] = [];
    sp.speakEach(['א', 'ב', 'ג'], (i) => steps.push(i));
    await vi.runAllTimersAsync();
    expect(synth.said).toEqual(['א']);
    expect(steps).toEqual([0, null]);
    expect(sp.failed).toBe('synthesis-failed');
  });

  it('counts a text that ends without starting as a failure', async () => {
    class SilentSynth extends FakeSynth {
      speak(u: FakeUtterance) {
        this.said.push(u.text);
        setTimeout(() => u.onend?.(), 0);
      }
    }
    const sp = speakerWith(new SilentSynth());
    const steps: (number | null)[] = [];
    sp.speakEach(['א', 'ב'], (i) => steps.push(i));
    await vi.runAllTimersAsync();
    expect(steps).toEqual([0, null]);
    expect(sp.failed).toBe('ended without starting');
  });

  it('tries a text that ends without starting once more before calling it a failure', async () => {
    /** Drops the first speak() at once (as Chrome can), then speaks normally. */
    class DropsFirstSynth extends FakeSynth {
      dropped = false;
      speak(u: FakeUtterance) {
        if (this.dropped) return super.speak(u);
        this.dropped = true;
        this.said.push(u.text);
        setTimeout(() => u.onend?.(), 0);
      }
    }
    const synth = new DropsFirstSynth();
    const sp = speakerWith(synth);
    const steps: (number | null)[] = [];
    sp.speakEach(['א', 'ב'], (i) => steps.push(i));
    await vi.runAllTimersAsync();
    expect(synth.said).toEqual(['א', 'א', 'ב']);
    expect(steps).toEqual([0, 1, null]);
    expect(sp.failed).toBeNull();
  });

  it("doesn't stop a run for a failure from before it started", async () => {
    /** Every utterance is blocked (no click yet): not a failure, and no start to clear the old one. */
    class BlockedSynth extends FakeSynth {
      speak(u: FakeUtterance) {
        this.said.push(u.text);
        setTimeout(() => u.onerror?.({ error: 'not-allowed' }), 0);
      }
    }
    const sp = speakerWith(new BlockedSynth());
    sp.failed = 'synthesis-failed';
    const steps: (number | null)[] = [];
    sp.speakEach(['א', 'ב'], (i) => steps.push(i));
    await vi.runAllTimersAsync();
    expect(steps).toEqual([0, 1, null]);
  });

  it("doesn't count a cancel as a failure, and clears a failure once speech plays", async () => {
    const synth = new FakeSynth();
    const sp = speakerWith(synth);
    sp.failed = 'synthesis-failed';
    sp.speakEach(['א', 'ב'], () => {});
    await vi.advanceTimersByTimeAsync(50);
    expect(sp.failed).toBeNull();
    sp.speak('ש');
    await vi.runAllTimersAsync();
    expect(sp.failed).toBeNull();
  });

  it("doesn't count speech blocked for want of a click as a broken voice", async () => {
    class BlockedSynth extends FakeSynth {
      speak(u: FakeUtterance) {
        this.said.push(u.text);
        setTimeout(() => u.onerror?.({ error: 'not-allowed' }), 0);
      }
    }
    const sp = speakerWith(new BlockedSynth());
    sp.speak('א');
    await vi.runAllTimersAsync();
    expect(sp.failed).toBeNull();
  });

  it('counts an end without a start as a failure only when it comes at once', async () => {
    /** An engine that skips the start event but does say the text. */
    class NoStartSynth extends FakeSynth {
      speak(u: FakeUtterance) {
        this.said.push(u.text);
        setTimeout(() => u.onend?.(), 600);
      }
    }
    const synth = new NoStartSynth();
    const sp = speakerWith(synth);
    const steps: (number | null)[] = [];
    sp.speakEach(['א', 'ב'], (i) => steps.push(i));
    await vi.runAllTimersAsync();
    expect(sp.failed).toBeNull();
    expect(steps).toEqual([0, 1, null]);
  });

  it("doesn't count the end of a text cut off by the next one", async () => {
    /** Ends a cancelled utterance with an end event, not an error, as some browsers do. */
    class EndOnCancelSynth extends FakeSynth {
      private queued: FakeUtterance | null = null;
      speak(u: FakeUtterance) {
        this.said.push(u.text);
        this.queued = u;
        this.speaking = true;
      }
      cancel() {
        const u = this.queued;
        this.queued = null;
        this.speaking = false;
        if (u) setTimeout(() => u.onend?.(), 0);
      }
    }
    const sp = speakerWith(new EndOnCancelSynth());
    sp.speak('א');
    sp.speak('ב');
    await vi.advanceTimersByTimeAsync(200);
    expect(sp.failed).toBeNull();
  });

  it('clears a voice failure once a recorded file plays', async () => {
    class GoodAudio extends EventTarget {
      pause() {}
      play() {
        setTimeout(() => this.dispatchEvent(new Event('playing')), 0);
        setTimeout(() => this.dispatchEvent(new Event('ended')), 100);
        return Promise.resolve();
      }
    }
    vi.stubGlobal('Audio', GoodAudio);
    const sp = speakerWith(new FakeSynth());
    (sp as unknown as { manifest: Map<string, string> }).manifest.set('א', 'alef.mp3');
    (sp as unknown as { manifest: Map<string, string> }).manifest.set('ב', 'bet.mp3');
    sp.failed = 'synthesis-failed';
    const steps: (number | null)[] = [];
    sp.speakEach(['א', 'ב'], (i) => steps.push(i));
    await vi.runAllTimersAsync();
    expect(sp.failed).toBeNull();
    expect(steps).toEqual([0, 1, null]);
  });
});

describe('Speaker.speakTimed', () => {
  /** A recording that plays for as long as the test likes. */
  class FakeAudio {
    static last: FakeAudio;
    currentTime = 0;
    paused = false;
    ended = false;
    private listeners: Record<string, () => void> = {};
    constructor(public src: string) {
      FakeAudio.last = this;
    }
    addEventListener(type: string, fn: () => void) {
      this.listeners[type] = fn;
    }
    play = () => Promise.resolve();
    pause = () => {};
    emit = (type: string) => this.listeners[type]();
  }
  const withRecording = () => {
    const sp = speakerWith(null);
    Object.assign(sp, { manifest: new Map([['א', 'a.m4a'], ['ב', 'b.m4a']]) });
    return sp;
  };

  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal('SpeechSynthesisUtterance', FakeUtterance);
    vi.stubGlobal('Audio', FakeAudio);
    vi.stubGlobal('requestAnimationFrame', (fn: () => void) => setTimeout(fn, 16));
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("gives the recording's time as it plays, then null once it has ended", () => {
    const times: (number | null)[] = [];
    withRecording().speakTimed('א', (t) => times.push(t));
    FakeAudio.last.currentTime = 0.2;
    vi.advanceTimersByTime(16);
    FakeAudio.last.emit('ended');
    vi.advanceTimersByTime(100);
    expect(times).toEqual([0, 0.2, null]);
  });

  it('starts part-way through, once the recording is ready to', () => {
    const times: (number | null)[] = [];
    withRecording().speakTimed('א', (t) => times.push(t), undefined, 1.5);
    vi.advanceTimersByTime(16);
    FakeAudio.last.emit('loadedmetadata');
    expect(FakeAudio.last.currentTime).toBe(1.5);
    FakeAudio.last.currentTime = 1.7;
    vi.advanceTimersByTime(16);
    FakeAudio.last.emit('ended');
    expect(times).toEqual([1.5, 1.5, 1.7, null]);
  });

  it('gives its very end, even when no frame came that late', () => {
    const times: (number | null)[] = [];
    withRecording().speakTimed('א', (t) => times.push(t));
    Object.assign(FakeAudio.last, { currentTime: 3, ended: true });
    FakeAudio.last.emit('ended');
    expect(times).toEqual([0, 3, null]);
  });

  it('leaves a file the browser won’t play to onFileFail, with no null first', async () => {
    vi.stubGlobal('Audio', class extends FakeAudio {
      paused = true;
      play = () => Promise.reject(new Error('not allowed'));
    });
    const times: (number | null)[] = [];
    const failed = vi.fn();
    withRecording().speakTimed('א', (t) => times.push(t), failed);
    await vi.advanceTimersByTimeAsync(50);
    expect(failed).toHaveBeenCalledOnce();
    expect(times).not.toContain(null);
  });

  it('gives null when something else is played, and nothing after', () => {
    const sp = withRecording();
    const times: (number | null)[] = [];
    sp.speakTimed('א', (t) => times.push(t));
    sp.speak('ב');
    vi.advanceTimersByTime(100);
    expect(times).toEqual([0, null]);
  });

  it('gives null when the file fails and speech synthesis takes over', async () => {
    const sp = speakerWith(new FakeSynth());
    Object.assign(sp, { manifest: new Map([['א', 'a.m4a']]) });
    const times: (number | null)[] = [];
    sp.speakTimed('א', (t) => times.push(t));
    FakeAudio.last.emit('error');
    vi.advanceTimersByTime(16);
    expect(times).toEqual([0, null]);
    await vi.runAllTimersAsync();
    expect(times).toEqual([0, null]);
  });

  it('calls onFileFail instead of speaking when the file fails', async () => {
    const synth = new FakeSynth();
    const sp = speakerWith(synth);
    Object.assign(sp, { manifest: new Map([['א', 'a.m4a']]) });
    const times: (number | null)[] = [];
    const failed = vi.fn();
    sp.speakTimed('א', (t) => times.push(t), failed);
    FakeAudio.last.emit('error');
    await vi.runAllTimersAsync();
    expect(failed).toHaveBeenCalledTimes(1);
    expect(times).toEqual([0]);
    expect(synth.said).toEqual([]);
  });

  it('still gives the time when no frames come, as in a tab out of sight', () => {
    vi.stubGlobal('requestAnimationFrame', () => 0);
    const times: (number | null)[] = [];
    withRecording().speakTimed('א', (t) => times.push(t));
    FakeAudio.last.currentTime = 0.5;
    FakeAudio.last.emit('timeupdate');
    FakeAudio.last.emit('ended');
    FakeAudio.last.emit('timeupdate');
    expect(times).toEqual([0, 0.5, null]);
  });

  it('gives null when the recording is paused from outside the app', () => {
    const times: (number | null)[] = [];
    withRecording().speakTimed('א', (t) => times.push(t));
    FakeAudio.last.paused = true;
    vi.advanceTimersByTime(100);
    expect(times).toEqual([0, null]);
  });

  it('gives only null for speech synthesis, which has no time', async () => {
    const times: (number | null)[] = [];
    speakerWith(new FakeSynth()).speakTimed('א', (t) => times.push(t));
    await vi.runAllTimersAsync();
    expect(times).toEqual([null]);
  });
});
