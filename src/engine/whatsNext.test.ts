import { describe, expect, it } from 'vitest';
import { courseLetters, vowels } from '../data/alphabet';
import { course } from '../data/course';
import { buildCourse, lessonsIn, lockedBy } from './lessons';
import { nextVerses, refRange, reviewCard, whatsNext, type VocabCard } from './whatsNext';

const all = lessonsIn(buildCourse(course, courseLetters, vowels));
const byId = (id: string) => all.find((l) => l.id === id)!;
type Done = Record<string, unknown>;
const done = (...ids: string[]): Done => Object.fromEntries(ids.map((id) => [id, { completedAt: 1 }]));
/** Every lesson up to and including this one. */
const upTo = (id: string) => done(...all.slice(0, all.findIndex((l) => l.id === id) + 1).map((l) => l.id));

const review: VocabCard = { screen: 'review', label: 'Practice', title: 'Review 3 words', go: 'Start review' };
const word: VocabCard = { screen: 'elohim', label: 'New word', go: 'Learn this word' };

/** The cards, as "kind id". */
const cards = (completed: Done, { just, rounds = {}, vocab, reader }: { just?: string; rounds?: Record<string, number>; vocab?: VocabCard[]; reader?: boolean } = {}) =>
  whatsNext({ all, completed, rounds: (l) => rounds[l.id] ?? 0, lockOf: (l) => lockedBy(l, completed, all), just, vocab, reader }).map((n) =>
    n.kind === 'reader' ? 'reader' : n.kind === 'vocab' ? `vocab ${n.card.screen}` : `${n.kind} ${n.lesson.id}`,
  );

describe('whatsNext', () => {
  it('is one card early on, with nothing to practice yet', () => {
    expect(cards(upTo('alphabet-1'), { just: 'alphabet-1' })).toEqual(['lesson alphabet-2']);
  });

  it('puts what Vocab has beside the next lesson, the first of it only', () => {
    expect(cards(upTo('alphabet-2'), { just: 'alphabet-2', vocab: [review, word] })).toEqual([`lesson ${all[all.indexOf(byId('alphabet-2')) + 1].id}`, 'vocab review']);
  });

  it('gives a practice as the next step when the course has one next', () => {
    expect(cards(upTo('alphabet-review'), { just: 'alphabet-review', vocab: [word] })).toEqual(['lesson sight-reading-letters', 'vocab elohim']);
  });

  it('gives the next round until the practice is complete, then moves on', () => {
    const before = upTo('alphabet-review');
    expect(cards(before, { just: 'sight-reading-letters', rounds: { 'sight-reading-letters': 1 } })).toEqual(['round sight-reading-letters']);
    const after = cards(upTo('sight-reading-letters'), { just: 'sight-reading-letters', rounds: { 'sight-reading-letters': 2 } });
    expect(after[0]).toMatch(/^lesson /);
    expect(after).not.toContain('practice sight-reading-letters');
  });

  it('counts the rounds left', () => {
    const [first] = whatsNext({ all, completed: upTo('alphabet-review'), rounds: () => 1, lockOf: () => undefined, just: 'sight-reading-letters' });
    expect(first).toMatchObject({ kind: 'round', left: byId('sight-reading-letters').rounds!.toComplete - 1 });
  });

  it('falls back on the furthest practice done, not one just done or on the first card', () => {
    const rounds = { 'sight-reading-letters': 2, transliteration: 5 };
    expect(cards(upTo('transliteration'), { rounds })[1]).toBe('practice transliteration');
    expect(cards(upTo('transliteration'), { rounds, just: 'transliteration' })[1]).toBe('practice sight-reading-letters');
  });

  it('suggests a reading practice with verses still to read before one to repeat', () => {
    const completed = done(...all.map((l) => l.id).filter((id) => id !== 'reading-genesis-1' && id !== all[1].id));
    const rounds = { 'full-sight-reading': 9, 'reading-genesis-1': 1 };
    expect(cards(completed, { rounds })).toContain('practice reading-genesis-1');
  });

  it('gives two things to practice once every lesson is finished', () => {
    const everything = done(...all.map((l) => l.id));
    const rounds = Object.fromEntries(all.filter((l) => l.kind === 'words').map((l) => [l.id, 99]));
    const two = cards(everything, { rounds, just: 'reading-psalms-1-2' });
    expect(two).toEqual(['practice reading-genesis-1', 'practice full-sight-reading']);
    expect(cards(everything, { rounds, vocab: [review] })).toEqual(['vocab review', 'practice reading-psalms-1-2']);
  });

  it('gives the Bible reader first once every lesson is finished, in place of the reading practices', () => {
    const everything = done(...all.map((l) => l.id));
    const rounds = Object.fromEntries(all.filter((l) => l.kind === 'words').map((l) => [l.id, 99]));
    expect(cards(everything, { rounds, reader: true, just: 'reading-psalms-1-2' })).toEqual(['reader', 'practice full-sight-reading']);
    expect(cards(everything, { rounds, reader: true, vocab: [review, word] })).toEqual(['reader', 'vocab review']);
  });

  it('puts the Bible reader beside the next lesson when there is one, after what Vocab has', () => {
    const completed = done(...all.map((l) => l.id).filter((id) => id !== all[1].id));
    const rounds = { 'full-sight-reading': 9 };
    expect(cards(completed, { rounds, reader: true })).toEqual([`lesson ${all[1].id}`, 'reader']);
    expect(cards(completed, { rounds, reader: true, vocab: [review] })).toEqual([`lesson ${all[1].id}`, 'vocab review']);
  });

  it('never suggests anything locked', () => {
    for (const lesson of all) {
      const completed = upTo(lesson.id);
      for (const n of whatsNext({ all, completed, rounds: () => 1, lockOf: (l) => lockedBy(l, completed, all), just: lesson.id })) if ('lesson' in n) expect(lockedBy(n.lesson, completed, all)).toBeUndefined();
    }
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
