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
});
