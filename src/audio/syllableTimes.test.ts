import { describe, expect, it } from 'vitest';
import { demoSplitWord } from '../components/SyllableSplit';
import { courseLetters, vowels } from '../data/alphabet';
import { course } from '../data/course';
import { readerPassages } from '../data/readerPassages';
import READING_WORDS from '../data/syllableReadingWords.json';
import { nfc } from '../engine/hebrew';
import { buildCourse, lessonsIn } from '../engine/lessons';
import { splitWord, syllablesIn } from '../engine/syllables';
import { SYLLABLE_TIMES, syllableAt } from './syllableTimes';

/** How many syllables a word has: Sight Reading Syllables' by its list, Full Sight Reading's, Reading Practice's, the Bible reader's and a lesson's by how it splits. */
const listed = new Map(Object.entries(READING_WORDS).map(([word, split]) => [nfc(word), split.split('-').length]));
const full = lessonsIn(buildCourse(course, courseLetters, vowels)).filter((l) => l.rounds?.full || l.rounds?.phrases).flatMap((l) => l.words);
const passages = readerPassages().flatMap((v) => v.verse.words.map((w) => w.item));
const read = new Map([...full, ...passages].filter((w) => !w.pointed?.divine).map((w) => [nfc(w.word), syllablesIn(splitWord(w)).length]));
const count = (word: string) => listed.get(word) ?? read.get(word) ?? syllablesIn(demoSplitWord(word)!).length;

describe('syllable times', () => {
  it.each([...SYLLABLE_TIMES])('%s has a time for each syllable, in order', (word, starts) => {
    expect(starts).toHaveLength(count(word));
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
