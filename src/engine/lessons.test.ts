import { describe, expect, it } from 'vitest';
import { content } from '../data';
import { LOOK_ALIKES, lessonUnits } from '../data/lessons';
import { DAGESH, nfc } from './hebrew';
import { OPTION_COUNT, RETRY_GAP, advance, buildUnits, chooseOptions, startPractice } from './lessons';

/** Deterministic random numbers, so failures reproduce. */
function seeded(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
}

const [alphabet] = buildUnits(lessonUnits, content.letters);
const lesson = (id: string) => alphabet.lessons.find((l) => l.id === id)!;

describe('alphabet lessons', () => {
  it('teach every letter shape once, without dagesh, before the review', () => {
    const taught = alphabet.lessons.flatMap((l) => l.items.map((i) => i.id));
    const shapes = Array.from({ length: 0x05ea - 0x05d0 + 1 }, (_, i) => String.fromCodePoint(0x05d0 + i))
      .filter((l) => l !== 'ש')
      .concat(nfc('שׁ'), nfc('שׂ'));
    expect([...taught].sort()).toEqual([...shapes].sort()); // 22 letters (ש as shin and sin) + 5 final forms
    expect(taught.some((t) => t.includes(DAGESH))).toBe(false);
  });

  it('end with a review that practices everything and teaches nothing new', () => {
    const review = alphabet.lessons.at(-1)!;
    expect(review.review).toBe(true);
    expect(review.items).toEqual([]);
    expect(review.practiceItems).toHaveLength(28);
  });

  it('only use letters that exist, and give every letter a tip', () => {
    const letters = new Set(content.letters.map((l) => nfc(l.letter)));
    for (const group of LOOK_ALIKES) for (const g of group) expect(letters.has(nfc(g))).toBe(true);
    for (const l of alphabet.lessons) for (const item of l.items) expect(item.tip.text.length).toBeGreaterThan(10);
  });
});

describe('answer options', () => {
  it('are four different letters, including the answer, all already taught', () => {
    const l = lesson('alphabet-3');
    for (let seed = 1; seed <= 20; seed++) {
      for (const item of l.practiceItems) {
        const options = chooseOptions(item, l.known, LOOK_ALIKES, seeded(seed));
        expect(options).toHaveLength(OPTION_COUNT);
        expect(new Set(options.map((o) => o.id)).size).toBe(OPTION_COUNT);
        expect(options).toContain(item);
        for (const o of options) expect(l.known).toContain(o);
      }
    }
  });

  it('prefer look-alikes once both have been taught', () => {
    const dalet = (id: string) => lesson(id).known.find((i) => i.id === 'ד')!;
    for (let seed = 1; seed <= 20; seed++) {
      // Lesson 5 teaches ר, so it is always a wrong answer for ד.
      const ids = chooseOptions(dalet('alphabet-5'), lesson('alphabet-5').known, LOOK_ALIKES, seeded(seed)).map((o) => o.id);
      expect(ids).toContain('ר');
    }
  });
});

describe('practice', () => {
  it('asks each letter both ways: first name it, then pick it by name', () => {
    const l = lesson('alphabet-1');
    for (let seed = 1; seed <= 20; seed++) {
      const p = startPractice(l, LOOK_ALIKES, seeded(seed));
      expect(p.total).toBe(10);
      expect(p.queue.slice(0, 5).every((q) => q.direction === 'name')).toBe(true);
      expect(p.queue.slice(5).every((q) => q.direction === 'letter')).toBe(true);
      expect(p.queue[5].item).not.toBe(p.queue[4].item);
    }
  });

  it('a review asks each letter once', () => {
    const review = alphabet.lessons.at(-1)!;
    const p = startPractice(review, LOOK_ALIKES, seeded(7));
    expect(p.queue.map((q) => q.item.id).sort()).toEqual(review.practiceItems.map((i) => i.id).sort());
  });

  it('brings a missed question back a few questions later, and ends when every question is right', () => {
    const l = lesson('alphabet-2');
    const random = seeded(3);
    let p = startPractice(l, LOOK_ALIKES, random);
    const missed = p.queue[0];
    p = advance(p, false, l, LOOK_ALIKES, random);
    expect(p.missed).toBe(1);
    expect(p.queue).toHaveLength(p.total);
    expect(p.queue[RETRY_GAP].item).toBe(missed.item);
    expect(p.queue[RETRY_GAP].direction).toBe(missed.direction);

    let steps = 0;
    while (p.queue.length > 0 && steps++ < 100) p = advance(p, true, l, LOOK_ALIKES, random);
    expect(p.queue).toHaveLength(0);
    expect(p.correct).toBe(p.total);
  });
});
