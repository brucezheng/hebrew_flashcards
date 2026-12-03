import { describe, expect, it } from 'vitest';
import { content } from '../data';
import { course } from '../data/course';
import { GENESIS_1 } from '../data/genesis1';
import { isMark } from './hebrew';
import { buildCourse, lessonsIn } from './lessons';
import {
  WORDS_PER_SESSION,
  WORD_RETRY_GAP,
  answerWord,
  isRight,
  letterTable,
  normalizeAnswer,
  pickWords,
  specialCharacters,
  startWordPractice,
  wordItem,
} from './words';

/**
 * Deterministic random numbers, so failures reproduce (mulberry32). Well mixed
 * from the first number, which matters here: every session's first word gets
 * the first number.
 */
function seeded(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const table = letterTable(content.letters);
const item = (word: string, count = 1) => wordItem({ word, count }, table);
const words = lessonsIn(buildCourse(course, content.letters)).find((l) => l.id === 'transliteration')!;

describe('the Genesis 1 word bank', () => {
  it('has every distinct word of the chapter, unpointed', () => {
    expect(GENESIS_1).toHaveLength(169);
    expect(GENESIS_1.reduce((n, w) => n + w.count, 0)).toBe(434);
    expect(new Set(GENESIS_1.map((w) => w.word)).size).toBe(169);
    for (const { word } of GENESIS_1) expect(Array.from(word).some(isMark)).toBe(false);
    expect(GENESIS_1[0]).toEqual({ word: 'אלהים', count: 32 });
  });

  it('is practiced at the end of Consonants, after the review', () => {
    expect(words.kind).toBe('words');
    expect(words.sectionTitle).toBe('Consonants');
    expect(words.words).toHaveLength(169);
    expect(words.items).toEqual([]);
  });
});

describe('transliterating a word', () => {
  it('reads each bare letter the way the lessons teach it', () => {
    expect(item('אלהים').translit).toBe("'lhym");
    expect(item('בראשית').translit).toBe("vr'shyt"); // ב without dagesh is v; bare ש is shin
    expect(item('החשך').translit).toBe('hẖshkh');
    expect(item('ערב').translit).toBe("'rv");
    expect(item('עץ').translit).toBe("'ts");
    expect(item('עוף').translit).toBe("'vf");
    expect(item('בקר').translit).toBe('vkr');
  });

  it('keeps the letters in reading order, with their names', () => {
    expect(item('טוב').letters.map((l) => [l.letter, l.name, l.translit])).toEqual([
      ['ט', 'Tet', 't'],
      ['ו', 'Vav', 'v'],
      ['ב', 'Bet', 'v'],
    ]);
  });

  it('rejects anything that is not a bare letter', () => {
    expect(() => item('אֱלֹהִים')).toThrow(/isn't a bare Hebrew letter/);
    expect(() => item('על־פני')).toThrow();
  });

  it('offers a button for each character not on an English keyboard', () => {
    expect(specialCharacters(words.words)).toEqual(
      expect.arrayContaining([
        { char: "'", letters: expect.arrayContaining(['א', 'ע']) },
        { char: 'ẖ', letters: ['ח'] },
      ]),
    );
    expect(specialCharacters(words.words)).toHaveLength(2);
  });
});

describe('checking an answer', () => {
  it('ignores case, spaces and the way an apostrophe or ẖ was typed', () => {
    const elohim = item('אלהים');
    for (const typed of ["'lhym", " 'LHYM ", '’lhym', 'ʼlhym', "' l h y m"]) expect(isRight(elohim, typed)).toBe(true);
    expect(isRight(item('חיה'), 'ḥyh')).toBe(true);
    expect(isRight(item('חיה'), 'ẖyh')).toBe(true); // ẖ typed as h + combining macron below
  });

  it('is strict about the letters', () => {
    expect(isRight(item('אלהים'), 'lhym')).toBe(false); // missing alef
    expect(isRight(item('חיה'), 'hyh')).toBe(false); // ח is ẖ, not h
    expect(isRight(item('בראשית'), "br'shyt")).toBe(false);
    expect(normalizeAnswer('ḤYH')).toBe('ẖyh');
  });
});

describe('word practice', () => {
  it('picks different words each session, more common words more often', () => {
    const bank = words.words;
    const seen = new Map<string, number>();
    for (let seed = 1; seed <= 400; seed++) {
      const picked = pickWords(bank, WORDS_PER_SESSION, seeded(seed));
      expect(picked).toHaveLength(WORDS_PER_SESSION);
      expect(new Set(picked).size).toBe(WORDS_PER_SESSION);
      for (const w of picked) seen.set(w.word, (seen.get(w.word) ?? 0) + 1);
    }
    const once = bank.filter((w) => w.count === 1);
    const avgOnce = once.reduce((n, w) => n + (seen.get(w.word) ?? 0), 0) / once.length;
    expect(seen.get('אלהים')!).toBeGreaterThan(3 * avgOnce);
    expect(once.filter((w) => seen.has(w.word)).length).toBeGreaterThan(once.length * 0.9);
  });

  it('starts with short, common words and works up to longer ones', () => {
    for (let seed = 1; seed <= 50; seed++) {
      const { queue } = startWordPractice(words.words, seeded(seed));
      for (let i = 1; i < queue.length; i++) {
        const [a, b] = [queue[i - 1], queue[i]];
        expect(a.letters.length).toBeLessThanOrEqual(b.letters.length);
        if (a.letters.length === b.letters.length) expect(a.count).toBeGreaterThanOrEqual(b.count);
      }
    }
  });

  it('brings a missed word back a few words later, and ends when every word is right', () => {
    let p = startWordPractice(words.words, seeded(5));
    const missed = p.queue[0];
    p = answerWord(p, false);
    p = answerWord(p, true);
    expect(p.queue[WORD_RETRY_GAP - 1]).toBe(missed);
    expect(p.missedWords).toEqual([missed.word]);

    let steps = 0;
    while (p.queue.length > 0 && steps++ < 100) p = answerWord(p, p.queue[0] !== missed);
    expect(p.queue[0]).toBe(missed); // missed again: still there
    p = answerWord(p, true);
    expect(p.queue).toHaveLength(0);
    expect(p.correct).toBe(p.total);
    expect(p.missedWords).toEqual([missed.word]);
  });
});
