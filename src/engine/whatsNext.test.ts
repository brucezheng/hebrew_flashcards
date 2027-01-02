import { describe, expect, it } from 'vitest';
import { courseLetters, vowels } from '../data/alphabet';
import { course } from '../data/course';
import { READER_ID } from './bibleReader';
import { buildCourse, lessonsIn, lockedBy } from './lessons';
import { goesAgain, nextVerses, practicedOn, refRange, reviewCard, whatsNext, type VocabCard } from './whatsNext';

const all = lessonsIn(buildCourse(course, courseLetters, vowels));
const byId = (id: string) => all.find((l) => l.id === id)!;
type Done = Record<string, unknown>;
const done = (...ids: string[]): Done => Object.fromEntries(ids.map((id) => [id, { completedAt: 1 }]));
/** Every lesson up to and including this one. */
const upTo = (id: string) => done(...all.slice(0, all.findIndex((l) => l.id === id) + 1).map((l) => l.id));

const review: VocabCard = { screen: 'review', label: 'Practice', title: 'Review 3 words', go: 'Start review' };
const word: VocabCard = { screen: 'elohim', label: 'New word', go: 'Learn this word' };

/** The cards, as "kind id". Today's practice is done, unless it says otherwise. */
const cards = (
  completed: Done,
  { just, rounds = {}, vocab, reader, practiced = true }: { just?: string; rounds?: Record<string, number>; vocab?: VocabCard[]; reader?: boolean; practiced?: boolean } = {},
) =>
  whatsNext({ all, completed, rounds: (l) => rounds[l.id] ?? 0, lockOf: (l) => lockedBy(l, completed, all), just, vocab, reader, practiced }).map((n) =>
    n.kind === 'reader' ? 'reader' : n.kind === 'vocab' ? `vocab ${n.card.screen}` : `${n.kind} ${n.lesson.id}`,
  );

describe('whatsNext', () => {
  const everything = done(...all.map((l) => l.id));

  it('is one card early on, with nothing to practice yet', () => {
    expect(cards(upTo('alphabet-1'), { just: 'alphabet-1' })).toEqual(['lesson alphabet-2']);
    expect(cards(upTo('alphabet-1'), { just: 'alphabet-1', practiced: false })).toEqual(['lesson alphabet-2']);
  });

  it('puts what Vocab has before the next lesson, the first of it only', () => {
    const next = `lesson ${all[all.indexOf(byId('alphabet-2')) + 1].id}`;
    expect(cards(upTo('alphabet-2'), { just: 'alphabet-2', vocab: [review, word] })).toEqual(['vocab review', next]);
    expect(cards(upTo('alphabet-2'), { just: 'alphabet-2', vocab: [word] })).toEqual(['vocab elohim', next]);
  });

  it('puts the welcome lessons before everything, the day\'s practice too', () => {
    const welcome = all.filter((l) => l.section === 'introduction');
    expect(welcome.map((l) => l.id)).toContain('welcome');
    for (const lesson of welcome) {
      const completed = done(...all.slice(0, all.indexOf(lesson)).map((l) => l.id));
      expect(cards(completed, { practiced: false, vocab: [word] })).toEqual([`lesson ${lesson.id}`, 'vocab elohim']);
    }
    // After them, what there is to practice comes first again.
    const last = welcome.at(-1)!;
    expect(cards(upTo(last.id), { just: last.id, practiced: false, vocab: [word] })).toEqual(['vocab elohim', `lesson ${all[all.indexOf(last) + 1].id}`]);
  });

  it('puts the practice first until one has been done today, then the next lesson', () => {
    const completed = upTo('transliteration');
    const next = `lesson ${all[all.indexOf(byId('transliteration')) + 1].id}`;
    expect(cards(completed, { practiced: false })).toEqual(['practice transliteration', next]);
    expect(cards(completed, { practiced: true })).toEqual([next, 'practice transliteration']);
    // With words ready, a practice done today isn't all there is to do.
    expect(cards(completed, { practiced: true, vocab: [review] })).toEqual(['vocab review', next]);
  });

  it('gives a practice as the next step when the course has one next', () => {
    expect(cards(upTo('alphabet-review'), { just: 'alphabet-review' })).toEqual(['lesson sight-reading-letters']);
  });

  it('gives the next round until the practice is complete, then moves on', () => {
    const before = upTo('alphabet-review');
    expect(cards(before, { just: 'sight-reading-letters', rounds: { 'sight-reading-letters': 1 } })).toEqual(['round sight-reading-letters']);
    const after = cards(upTo('sight-reading-letters'), { just: 'sight-reading-letters', rounds: { 'sight-reading-letters': 2 } });
    expect(after[0]).toMatch(/^lesson /);
  });

  it('counts the rounds left', () => {
    const [first] = whatsNext({ all, completed: upTo('alphabet-review'), rounds: () => 1, lockOf: () => undefined, just: 'sight-reading-letters', practiced: true });
    expect(first).toMatchObject({ kind: 'round', left: byId('sight-reading-letters').rounds!.toComplete - 1 });
  });

  it('gives the newest practice, even one just done, or the one before it when the course card is that one', () => {
    const rounds = { 'sight-reading-letters': 2, transliteration: 5 };
    expect(cards(upTo('transliteration'), { rounds })[1]).toBe('practice transliteration');
    expect(cards(upTo('transliteration'), { rounds, just: 'transliteration' })[1]).toBe('practice transliteration');
    expect(cards(upTo('transliteration'), { rounds, just: 'sight-reading-letters' })[1]).toBe('practice transliteration');
    expect(cards(upTo('sight-reading-letters'), { rounds: { 'sight-reading-letters': 2, transliteration: 1 }, just: 'transliteration' })).toEqual(['round transliteration', 'practice sight-reading-letters']);
  });

  it('has no course card once every lesson is finished', () => {
    expect(cards(everything)).toEqual(['practice reading-psalms-1-2']);
    expect(cards(everything, { reader: true, just: 'reading-psalms-1-2' })).toEqual(['reader']);
    expect(cards(everything, { reader: true, vocab: [review, word] })).toEqual(['vocab review']);
  });

  it('gives the Bible reader as the newest practice once it is open', () => {
    const completed = done(...all.map((l) => l.id).filter((id) => id !== all[1].id));
    expect(cards(completed, { reader: true })).toEqual([`lesson ${all[1].id}`, 'reader']);
    expect(cards(completed, { reader: true, practiced: false })).toEqual(['reader', `lesson ${all[1].id}`]);
    expect(cards(completed, { reader: true, vocab: [review] })).toEqual(['vocab review', `lesson ${all[1].id}`]);
  });

  it('never suggests anything locked, or the same thing twice', () => {
    for (const lesson of all) {
      const completed = upTo(lesson.id);
      for (const done of [completed, upTo(all[Math.max(0, all.indexOf(lesson) - 1)].id)]) {
        const next = whatsNext({ all, completed: done, rounds: () => 1, lockOf: (l) => lockedBy(l, done, all), just: lesson.id });
        const ids = next.flatMap((n) => ('lesson' in n ? [n.lesson.id] : []));
        expect(new Set(ids).size).toBe(ids.length);
        for (const id of ids) if (id !== lesson.id) expect(lockedBy(byId(id), done, all)).toBeUndefined();
      }
    }
  });
});

describe('going again', () => {
  const lesson = byId('transliteration');

  it('is a card when the card is what was just done', () => {
    expect(goesAgain({ kind: 'round', lesson, left: 1 }, lesson.id)).toBe(true);
    expect(goesAgain({ kind: 'practice', lesson }, lesson.id)).toBe(true);
    expect(goesAgain({ kind: 'practice', lesson }, 'sight-reading-letters')).toBe(false);
    expect(goesAgain({ kind: 'reader' }, READER_ID)).toBe(true);
    expect(goesAgain({ kind: 'reader' }, lesson.id)).toBe(false);
    expect(goesAgain({ kind: 'vocab', card: review }, undefined)).toBe(false);
  });
});

describe("today's practice", () => {
  const log = (day: string, kind: 'lesson' | 'round', lessonId: string) => ({ s: { id: 's', day, at: 1, kind, lessonId } });

  it('is a round of a practice or of the Bible reader, that day', () => {
    expect(practicedOn(log('2027-01-01', 'round', 'transliteration'), '2027-01-01')).toBe(true);
    expect(practicedOn(log('2027-01-01', 'round', `${READER_ID}/genesis`), '2027-01-01')).toBe(true);
    expect(practicedOn(log('2026-12-31', 'round', 'transliteration'), '2027-01-01')).toBe(false);
    expect(practicedOn({}, '2027-01-01')).toBe(false);
  });

  it("isn't a lesson, or a review of words", () => {
    expect(practicedOn(log('2027-01-01', 'lesson', 'alphabet-1'), '2027-01-01')).toBe(false);
    expect(practicedOn(log('2027-01-01', 'lesson', 'verse-of-the-day'), '2027-01-01')).toBe(false);
    expect(practicedOn(log('2027-01-01', 'round', 'vocab-review'), '2027-01-01')).toBe(false);
  });
});

describe('the next verses of a reading practice', () => {
  const genesis = byId('reading-genesis-1');

  it('are where its next round starts, until the passage is read', () => {
    expect(nextVerses(genesis, 0)[0].ref).toBe('Genesis 1:1');
    expect(nextVerses(genesis, 99)).toEqual([]);
    expect(nextVerses(byId('sight-reading-letters'), 0)).toEqual([]);
  });

  it('are written as one reference', () => {
    const refs = (...list: string[]) => refRange(list.map((ref) => ({ ref })));
    expect(refs('Genesis 1:7')).toBe('Genesis 1:7');
    expect(refs('Genesis 1:7', 'Genesis 1:8', 'Genesis 1:9')).toBe('Genesis 1:7–9');
    expect(refs('Genesis 1:31', 'Genesis 2:1')).toBe('Genesis 1:31–2:1');
    expect(refs('Psalm 1:6', 'Psalm 2:1')).toBe('Psalm 1:6–2:1');
  });
});

describe('the review card on Home', () => {
  const verse: VocabCard = { screen: 'verse', label: 'Verse of the day', title: 'Genesis 1:3', go: 'Start' };

  it('is the review, when Vocab has one', () => {
    expect(reviewCard([verse, review, word])).toBe(review);
    expect(reviewCard([verse, word])).toBeUndefined();
    expect(reviewCard()).toBeUndefined();
  });
});
