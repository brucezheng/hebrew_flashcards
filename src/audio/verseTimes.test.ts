import { afterEach, describe, expect, it, vi } from 'vitest';
import { readerPassages } from '../data/readerPassages';
import { speaker } from './speaker';
import { sayVerse } from './verseTimes';

/** Genesis 2:4, which has a recording and word times. */
const { verse } = readerPassages()[0];
const words = verse.words.map((w) => w.item.word);

/** What the speaker is asked to say, with a recording of the verse or none, and a Hebrew voice or none. */
function withSpeaker({ recording, voice }: { recording: boolean; voice: boolean }) {
  vi.spyOn(speaker, 'hasFile').mockReturnValue(recording);
  vi.spyOn(speaker, 'canPlay').mockReturnValue(voice);
  vi.spyOn(speaker, 'hasVoice', 'get').mockReturnValue(voice);
  return {
    timed: vi.spyOn(speaker, 'speakTimed').mockImplementation(() => {}),
    each: vi.spyOn(speaker, 'speakEach').mockImplementation(() => {}),
  };
}

afterEach(() => vi.restoreAllMocks());

describe('sayVerse', () => {
  it('says the rest word by word, from where it was, when the recording won’t play', () => {
    const { timed, each } = withSpeaker({ recording: true, voice: true });
    const said: (number | null)[] = [];
    sayVerse(verse, (w) => said.push(w), 2);
    const [, onTime, onFileFail, startAt] = timed.mock.calls[0];
    onTime(startAt!);
    onFileFail!();
    expect(each.mock.calls[0][0]).toEqual(words.slice(2));
    each.mock.calls[0][1](0);
    each.mock.calls[0][1](1);
    each.mock.calls[0][1](null);
    expect(said).toEqual([2, 2, 3, null]);
  });

  it('is over at once when the recording won’t play and there’s no voice', () => {
    const { timed, each } = withSpeaker({ recording: true, voice: false });
    const said: (number | null)[] = [];
    sayVerse(verse, (w) => said.push(w));
    timed.mock.calls[0][2]!();
    expect(each).not.toHaveBeenCalled();
    expect(said).toEqual([null]);
  });

  it('is over at once when none of its words can be said', () => {
    withSpeaker({ recording: false, voice: false });
    const said: (number | null)[] = [];
    sayVerse(verse, (w) => said.push(w), 3);
    expect(said).toEqual([null]);
  });
});
