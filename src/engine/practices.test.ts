import { describe, expect, it } from 'vitest';
import { courseLetters, vowels } from '../data/alphabet';
import { course } from '../data/course';
import { buildCourse, lessonsIn, lockedBy, unlockedPractices } from './lessons';

const allLessons = lessonsIn(buildCourse(course, courseLetters, vowels));

describe('unlockedPractices', () => {
  type Done = Record<string, unknown>;
  const done = (...ids: string[]): Done => Object.fromEntries(ids.map((id) => [id, { completedAt: 1 }]));
  const unlocked = (completed: Done, rounds: Record<string, number> = {}) =>
    unlockedPractices(allLessons, completed, (l) => rounds[l.id] ?? 0, (l) => lockedBy(l, completed, allLessons)).map((l) => l.id);
  const before = (id: string) => allLessons[allLessons.findIndex((l) => l.id === id) - 1].id;

  it('is every practice in the course, so the rules below cover them all', () => {
    expect(allLessons.filter((l) => l.kind === 'words').map((l) => l.id)).toEqual([
      'sight-reading-letters',
      'transliteration',
      'sight-reading-variants',
      'sight-reading-vowels',
      'sight-reading-vowels-2',
      'syllable-splitting',
      'sight-reading-syllables',
      'full-sight-reading',
      'reading-genesis-1',
      'reading-psalms-1-2',
    ]);
  });

  it('unlocks nothing at the start', () => {
    expect(unlocked({})).toEqual([]);
    expect(unlocked(done('welcome', 'alphabet-1', 'alphabet-6'))).toEqual([]);
  });

  it('unlocks Sight Reading Letters once the lesson before it is complete', () => {
    expect(before('sight-reading-letters')).toBe('alphabet-review');
    expect(unlocked(done('alphabet-review'))).toEqual(['sight-reading-letters']);
  });

  it('unlocks a practice the learner has already done a round of, even skipping the lesson before it', () => {
    expect(unlocked({}, { 'sight-reading-letters': 1 })).toEqual(['sight-reading-letters']);
  });

  it('unlocks Sight Reading Words once Sight Reading Letters is complete', () => {
    expect(unlocked(done('alphabet-review'), { 'sight-reading-letters': 1 })).toEqual(['sight-reading-letters']);
    expect(unlocked(done('alphabet-review', 'sight-reading-letters'), { 'sight-reading-letters': 2 })).toEqual([
      'sight-reading-letters',
      'transliteration',
    ]);
  });

  it('unlocks Sight Reading Letter Variants once Review: Letter Variants is complete', () => {
    const letters = done('alphabet-review', 'sight-reading-letters', 'transliteration');
    expect(unlocked(letters)).toEqual(['sight-reading-letters', 'transliteration']);
    expect(before('sight-reading-variants')).toBe('letter-variants-review');
    expect(unlocked({ ...letters, ...done('letter-variants-review') })).toEqual([
      'sight-reading-letters',
      'transliteration',
      'sight-reading-variants',
    ]);
  });

  it('unlocks Sight Reading Vowels once Review: Vowel Marks is complete', () => {
    const variants = done('alphabet-review', 'sight-reading-letters', 'transliteration', 'letter-variants-review');
    expect(before('sight-reading-vowels')).toBe('vowel-review');
    expect(unlocked(variants)).not.toContain('sight-reading-vowels');
    expect(unlocked({ ...variants, ...done('vowel-review') })).toContain('sight-reading-vowels');
  });

  it('unlocks Sight Reading Vowels 2 once Vowel Mark Exceptions is complete', () => {
    const vowels = done('alphabet-review', 'sight-reading-letters', 'transliteration', 'letter-variants-review', 'vowel-review');
    expect(before('sight-reading-vowels-2')).toBe('exceptions');
    expect(unlocked(vowels)).not.toContain('sight-reading-vowels-2');
    expect(unlocked({ ...vowels, ...done('exceptions') })).toContain('sight-reading-vowels-2');
  });

  it('unlocks Syllable Splitting once Silent Sheva is complete', () => {
    const syllables = done('alphabet-review', 'sight-reading-letters', 'transliteration', 'doubling-dagesh');
    expect(before('syllable-splitting')).toBe('silent-sheva');
    expect(unlocked(syllables)).not.toContain('syllable-splitting');
    expect(unlocked({ ...syllables, ...done('silent-sheva') })).toContain('syllable-splitting');
  });

  it('unlocks Sight Reading Syllables once Syllable Splitting is complete', () => {
    const splitting = done('alphabet-review', 'sight-reading-letters', 'transliteration', 'silent-sheva');
    expect(before('sight-reading-syllables')).toBe('syllable-splitting');
    expect(unlocked(splitting)).not.toContain('sight-reading-syllables');
    expect(unlocked({ ...splitting, ...done('syllable-splitting') })).toContain('sight-reading-syllables');
  });

  it('unlocks Full Sight Reading, the next section, once Sight Reading Syllables is complete', () => {
    const syllables = done('alphabet-review', 'sight-reading-letters', 'transliteration', 'syllable-splitting');
    expect(before('full-sight-reading')).toBe('sight-reading-syllables');
    expect(unlocked(syllables)).not.toContain('full-sight-reading');
    expect(unlocked({ ...syllables, ...done('sight-reading-syllables') })).toContain('full-sight-reading');
  });

  it('unlocks Reading Practice: Genesis 1 once Full Sight Reading is complete', () => {
    const full = done('alphabet-review', 'sight-reading-letters', 'transliteration', 'syllable-splitting', 'sight-reading-syllables');
    expect(before('reading-genesis-1')).toBe('full-sight-reading');
    expect(unlocked(full)).not.toContain('reading-genesis-1');
    expect(unlocked({ ...full, ...done('full-sight-reading') })).toContain('reading-genesis-1');
  });

  it('unlocks Reading Practice: Psalms 1 and 2 once The Creation Narrative is complete', () => {
    const creation = done('alphabet-review', 'sight-reading-letters', 'transliteration', 'syllable-splitting', 'sight-reading-syllables', 'full-sight-reading');
    expect(before('reading-psalms-1-2')).toBe('reading-genesis-1');
    expect(unlocked(creation)).not.toContain('reading-psalms-1-2');
    expect(unlocked({ ...creation, ...done('reading-genesis-1') })).toContain('reading-psalms-1-2');
  });

  it('keeps a practice locked while the lesson it requires is not complete, whatever else is', () => {
    // Rounds done before the lock (a synced device, a lesson ID that moved): still locked.
    expect(unlocked(done('letter-variants-review'), { 'sight-reading-variants': 1 })).toEqual([]);
  });
});
