import { describe, expect, it } from 'vitest';
import { demoSplitWord } from '../components/SyllableSplit';
import { syllablesIn } from '../engine/syllables';
import { SYLLABLE_TIMES, syllableAt } from './syllableTimes';

describe('syllable times', () => {
  it.each([...SYLLABLE_TIMES])('%s has a time for each syllable, in order', (word, starts) => {
    expect(starts).toHaveLength(syllablesIn(demoSplitWord(word)!).length);
    expect(starts).toEqual([...new Set(starts)].sort((a, b) => a - b));
  });

  it('starts on the first syllable and ends on the last', () => {
    const [be, re, shit] = SYLLABLE_TIMES.get('בְּרֵאשִׁית'.normalize('NFC'))!;
    const at = (seconds: number) => syllableAt('בְּרֵאשִׁית', seconds);
    expect([0, be, re, shit, 10].map(at)).toEqual([0, 0, 1, 2, 2]);
  });

  it("is null for a word whose times aren't known", () => {
    expect(syllableAt('שָׁלוֹם', 0)).toBeNull();
  });
});
