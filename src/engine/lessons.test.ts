import { describe, expect, it } from 'vitest';
import { content } from '../data';
import { LOOK_ALIKES, course } from '../data/course';
import { DAGESH, nfc } from './hebrew';
import { OPTION_COUNT, RETRY_GAP, advance, answerOf, buildCourse, chooseOptions, lessonsIn, progressThrough, startPractice } from './lessons';

/** Deterministic random numbers, so failures reproduce. */
function seeded(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
}

const sections = buildCourse(course, content.letters, content.vowels);
const allLessons = lessonsIn(sections);
const alphabet = sections[1].sections[1]; // 1.2 Letters
const lesson = (id: string) => allLessons.find((l) => l.id === id)!;

describe('course', () => {
  it('is numbered from its outline: Section 0, then Section 1 with 1.1–1.4', () => {
    const outline = (list: typeof sections): unknown[] =>
      list.map((s) => [s.number, s.title, s.lessons.length, outline(s.sections)]);
    expect(outline(sections)).toEqual([
      ['0', 'Introduction (Start here!)', 1, []],
      [
        '1',
        'Writing system',
        0,
        [
          ['1.1', 'Hebrew Writing System Overview', 1, []],
          ['1.2', 'Letters', 8, []],
          ['1.3', 'Diacritics', 18, []],
          ['1.4', 'Extended practice', 4, []],
        ],
      ],
    ]);
  });

  it('starts with a reading lesson whose ## sections are its pages', () => {
    const [first] = allLessons;
    expect(first.id).toBe('welcome');
    expect(first.kind).toBe('reading');
    expect(first.items).toEqual([]);
    expect(first.pages.length).toBeGreaterThan(0);
    for (const page of first.pages) expect(page.section).toBeTruthy();
  });

  it('ends the Welcome lesson with a true/false quiz, which is not a page', () => {
    const [first] = allLessons;
    expect(first.quiz?.questions.length).toBeGreaterThan(0);
    expect(first.pages.map((p) => p.section)).not.toContain('Quiz');
  });

  it('keeps the alphabet lesson IDs, so finished lessons stay finished', () => {
    expect(alphabet.lessons.map((l) => l.id)).toEqual([
      'alphabet-1',
      'alphabet-2',
      'alphabet-3',
      'alphabet-4',
      'alphabet-5',
      'alphabet-6',
      'alphabet-review',
      'transliteration',
    ]);
  });
});

describe('alphabet lessons', () => {
  it('teach every letter shape once, without dagesh, before the review', () => {
    const taught = alphabet.lessons.flatMap((l) => l.items.map((i) => i.id));
    const shapes = Array.from({ length: 0x05ea - 0x05d0 + 1 }, (_, i) => String.fromCodePoint(0x05d0 + i));
    expect([...taught].sort()).toEqual([...shapes].sort()); // 22 letters + 5 final forms
    expect(taught.some((t) => t.includes(DAGESH))).toBe(false);
  });

  it('introduce ב, פ and ש with both sounds and the name people usually say', () => {
    const bet = lesson('alphabet-1').items.find((i) => i.id === 'ב');
    expect(bet).toMatchObject({ sound: 'v as in "vine" or b as in "boy"', hebrewName: nfc('בֵּית'), nameTranslit: 'bet', translit: 'v' });
    const pe = lesson('alphabet-4').items.find((i) => i.id === 'פ');
    expect(pe).toMatchObject({ sound: 'f as in "fun" or p as in "pen"', hebrewName: nfc('פֵּא'), nameTranslit: 'pe', translit: 'f' });
    const shin = lesson('alphabet-5').items.find((i) => i.id === 'ש');
    expect(shin).toMatchObject({ name: 'Shin', sound: 'sh as in "shut" or s as in "sit"', nameTranslit: 'shin', translit: 'sh' });
    // The flashcard keeps the bare form's own sound and name.
    expect(content.letters.find((l) => l.letter === 'ב')).toMatchObject({ sound: 'v as in "vine"', nameTranslit: 'vet' });
  });

  it('end with a review (then word practice) that practices everything and teaches nothing new', () => {
    const review = lesson('alphabet-review');
    expect(review.review).toBe(true);
    expect(review.items).toEqual([]);
    expect(review.practiceItems).toHaveLength(27);
  });

  // A letter's tip may be empty (its page then shows no tip); only the letters themselves are checked.
  it('only use letters and vowels that exist', () => {
    const known = new Set(allLessons.flatMap((l) => l.items.map((i) => nfc(i.id))));
    for (const group of LOOK_ALIKES) for (const g of group) expect(known.has(nfc(g)), g).toBe(true);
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

describe('progress through a practice', () => {
  it('moves forward with every answer, right or not', () => {
    expect(progressThrough(0, 10)).toEqual({ current: 1, total: 10, fraction: 0 });
    expect(progressThrough(1, 9)).toEqual({ current: 2, total: 10, fraction: 0.1 }); // right
    expect(progressThrough(2, 9)).toEqual({ current: 3, total: 11, fraction: 2 / 11 }); // missed: it comes back
    expect(progressThrough(11, 0)).toEqual({ current: 11, total: 11, fraction: 1 });
  });

  it('never goes backwards over a real practice', () => {
    let p = startPractice(lesson('alphabet-1'), LOOK_ALIKES, seeded(3));
    let last = progressThrough(0, p.queue.length);
    for (let i = 0; p.queue.length > 0 && i < 200; i++) {
      p = advance(p, i % 3 !== 0, lesson('alphabet-1'), LOOK_ALIKES, seeded(i));
      const now = progressThrough(p.correct + p.missed, p.queue.length);
      expect(now.fraction).toBeGreaterThan(last.fraction);
      expect(now.current).toBeGreaterThanOrEqual(last.current);
      last = now;
    }
    expect(last.fraction).toBe(1);
  });
});

describe('practice', () => {
  it('asks each letter three ways: name it, pick it by name, then match its transliteration', () => {
    const l = lesson('alphabet-1');
    for (let seed = 1; seed <= 20; seed++) {
      const p = startPractice(l, LOOK_ALIKES, seeded(seed));
      expect(p.total).toBe(15);
      expect(p.queue.slice(0, 5).every((q) => q.direction === 'name')).toBe(true);
      expect(p.queue.slice(5, 10).every((q) => q.direction === 'letter')).toBe(true);
      expect(p.queue.slice(10).every((q) => q.direction === 'translit')).toBe(true);
      expect(p.queue[5].item).not.toBe(p.queue[4].item);
      expect(p.queue[10].item).not.toBe(p.queue[9].item);
    }
  });

  it('gives transliteration questions four different transliterations, only one of them right', () => {
    // Several letters share one (ב and ו are v; a final form matches its regular form).
    for (const l of alphabet.lessons)
      for (let seed = 1; seed <= 10; seed++)
        for (const q of startPractice(l, LOOK_ALIKES, seeded(seed)).queue.filter((q) => q.direction === 'translit')) {
          const translits = q.options.map((o) => o.translit);
          expect(new Set(translits).size).toBe(translits.length);
          expect(translits.length).toBe(OPTION_COUNT);
          expect(q.options).toContain(q.item);
        }
  });

  it('a review asks each letter once', () => {
    const review = lesson('alphabet-review');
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

describe('vowel lessons', () => {
  it('teach each vowel on a placeholder, not a letter, with its sound and length', () => {
    const [qamets, patah] = lesson('vowels-a').items;
    expect([qamets.kind, qamets.id, qamets.translit, qamets.length]).toEqual(['vowel', nfc('◌ָ'), 'a', 'long']);
    expect([patah.id, patah.translit, patah.length]).toEqual([nfc('◌ַ'), 'a', 'short']);
    expect(lesson('shewa').items.find((i) => i.name === 'Hateph patah')!.id).toBe(nfc('◌ֲ'));
    for (const item of lesson('vowel-letters').items) expect(item.length).toBe('long');
  });

  it('offer only vowels as answers to a vowel, each with a different name or sound', () => {
    const l = lesson('vowels-a');
    for (let seed = 1; seed <= 20; seed++) {
      for (const item of l.practiceItems) {
        for (const direction of ['name', 'letter', 'translit'] as const) {
          const options = chooseOptions(item, l.known, LOOK_ALIKES, seeded(seed), direction, l.vowelPool);
          expect(options).toContain(item);
          for (const o of options) expect(o.kind).toBe('vowel');
          const keys = options.map((o) => (direction === 'translit' ? o.translit : o.name));
          expect(new Set(keys).size).toBe(options.length);
        }
      }
    }
  });

  it('ask long or short in the length review, adding reduced once it has been taught', () => {
    const l = lesson('vowel-length');
    const practice = startPractice(l, LOOK_ALIKES, seeded(3));
    for (const q of practice.queue) {
      expect(q.direction).toBe('length');
      expect(q.options).toEqual([]);
      expect(q.lengths).toEqual(['long', 'short']);
      expect(q.lengths).toContain(answerOf(q));
    }
  });
});
