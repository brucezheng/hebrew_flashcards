import { describe, expect, it } from 'vitest';
import { copySections } from '../copy/content';
import { content } from '../data';
import { LOOK_ALIKES, course } from '../data/course';
import { GENESIS_1 } from '../data/genesis1';
import { GLOSSES } from '../data/glosses';
import { SENTENCES } from '../data/passages';
import { POINTED_WORDS } from '../data/pointedWords';
import { PSALM_2 } from '../data/psalm2';
import { TRANSLATIONS } from '../data/translations';
import { isMark, nfc } from './hebrew';
import { buildCourse, lessonsIn } from './lessons';
import {
  WORDS_PER_SESSION,
  answerWord,
  dottedVariants,
  findDotReadings,
  findMixUp,
  findShapeReadings,
  findSlips,
  hasVowels,
  isRight,
  mixUpPairs,
  isRoundOver,
  letterTable,
  mergeWordBanks,
  normalizeAnswer,
  pickWords,
  plannedRounds,
  specialCharacters,
  startWordPractice,
  stillMissed,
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

describe('the word banks', () => {
  it('has every distinct word of the chapter, unpointed', () => {
    expect(GENESIS_1).toHaveLength(169);
    expect(GENESIS_1.reduce((n, w) => n + w.count, 0)).toBe(434);
    expect(new Set(GENESIS_1.map((w) => w.word)).size).toBe(169);
    for (const { word } of GENESIS_1) expect(Array.from(word).some(isMark)).toBe(false);
    expect(GENESIS_1[0]).toEqual({ word: 'אלהים', count: 32 });
  });

  it('has every distinct word of Psalm 2, unpointed, Samekh included', () => {
    expect(PSALM_2).toHaveLength(84);
    expect(PSALM_2.reduce((n, w) => n + w.count, 0)).toBe(92);
    expect(new Set(PSALM_2.map((w) => w.word)).size).toBe(84);
    for (const { word } of PSALM_2) expect(Array.from(word).some(isMark)).toBe(false);
    expect(PSALM_2.filter((w) => w.word.includes('ס')).map((w) => w.word)).toContain('נוסדו');
  });

  it('merges words found in both, adding up their counts', () => {
    const merged = mergeWordBanks(GENESIS_1, PSALM_2);
    const shared = GENESIS_1.filter((g) => PSALM_2.some((p) => p.word === g.word));
    expect(merged).toHaveLength(169 + 84 - shared.length);
    expect(merged.reduce((n, w) => n + w.count, 0)).toBe(434 + 92);
    expect(merged.find((w) => w.word === 'ארץ')).toEqual({ word: 'ארץ', count: 2 + 3 });
  });

  it('is practiced at the end of Letters, after the review, from Genesis 1 and Psalm 2', () => {
    expect(words.kind).toBe('words');
    expect(words.sectionTitle).toBe('Letters');
    expect(words.words).toHaveLength(mergeWordBanks(GENESIS_1, PSALM_2).length);
    expect(words.items).toEqual([]);
  });

  it('has every letter and final form between them', () => {
    const letters = new Set(words.words.flatMap((w) => w.letters.map((l) => l.letter)));
    expect([...'אבגדהוזחטיכךלמםנןסעפףצץקרשת'].filter((l) => !letters.has(l))).toEqual([]);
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

  it('notices vowels, which no letter is written with', () => {
    expect(hasVowels('et')).toBe(true);
    expect(hasVowels('Elohim')).toBe(true);
    expect(hasVowels("'t")).toBe(false);
    expect(hasVowels('ẖshkh')).toBe(false);
    for (const w of words.words) expect(hasVowels(w.translit)).toBe(false);
  });
});

describe('letters read as their dotted forms', () => {
  const dotted = dottedVariants(content.letters);
  const readings = (word: string, typed: string) =>
    findDotReadings(item(word), typed, dotted)?.map((r) => [r.letter.letter, r.readAs.translit]);

  it('knows which letters a dot changes', () => {
    expect(Object.fromEntries([...dotted].map(([bare, vs]) => [bare, vs.map((v) => v.translit)]))).toEqual({
      ב: ['b'],
      כ: ['k'],
      פ: ['p'],
      ש: ['s'],
    });
  });

  it('spots b, k, p and s for ב, כ, פ and ש', () => {
    expect(readings('בראשית', "br'shyt")).toEqual([['ב', 'b']]);
    expect(readings('שמים', 'smym')).toEqual([['ש', 's']]);
    expect(readings('פני', 'pny')).toEqual([['פ', 'p']]);
    expect(readings('כי', 'ky')).toEqual([['כ', 'k']]);
    expect(readings('בראשית', "br'syt")).toEqual([
      ['ב', 'b'],
      ['ש', 's'],
    ]);
  });

  it('needs everything else to be right', () => {
    expect(readings('בראשית', "vr'shyt")).toBeUndefined(); // right
    expect(readings('בראשית', 'brshyt')).toBeUndefined(); // b, and the alef is missing
    expect(readings('חיה', 'hyh')).toBeUndefined(); // a look-alike, not a dot
  });
});

describe('Yod typed as an apostrophe', () => {
  const shapes = (word: string, typed: string) => findShapeReadings(item(word), typed)?.map((r) => [r.letter.letter, r.typed]);

  it('spots one Yod or more written as the apostrophe it looks like', () => {
    expect(shapes('ימים', "'mym")).toEqual([['י', "'"]]);
    expect(shapes('ימים', "'m'm")).toEqual([
      ['י', "'"],
      ['י', "'"],
    ]);
    expect(shapes('ימים', '’mym')).toEqual([['י', "'"]]); // a curly apostrophe
  });

  it('needs everything else to be right', () => {
    expect(shapes('ימים', 'ymym')).toBeUndefined(); // right
    expect(shapes('ימים', "'mm")).toBeUndefined(); // and a letter missing
    expect(shapes('אלהים', "'lh'm")).toEqual([['י', "'"]]); // the real alef stays '
    expect(shapes('אלהים', 'lhym')).toBeUndefined(); // alef left out: not a Yod
  });
});

describe('look-alike mix-ups', () => {
  const letters = [...letterTable(content.letters).values()];
  const mixUp = (word: string, typed: string) => {
    const m = findMixUp(item(word), typed, letters, LOOK_ALIKES);
    return m && [m.letter.letter, m.readAs.letter];
  };

  it('spots one letter read as its look-alike', () => {
    expect(mixUp('חיה', 'hyh')).toEqual(['ח', 'ה']); // Het read as He
    expect(mixUp('אלהים', "'lẖym")).toEqual(['ה', 'ח']);
    expect(mixUp('ארץ', "'dts")).toEqual(['ר', 'ד']);
    expect(mixUp('ויאמר', "vn'mr")).toEqual(['י', 'ן']); // a short stroke read as a long one
    expect(mixUp('ויאמר', "vl'mr")).toBeNull(); // י read as ל: not look-alikes
  });

  it('needs everything else to be right', () => {
    expect(mixUp('חיה', 'ẖyẖ')).toEqual(['ה', 'ח']);
    expect(mixUp('חיה', 'hyẖ')).toBeNull(); // both swapped: two letters wrong
    expect(mixUp('חיה', 'hyy')).toBeNull(); // ח read as ה, and ה as י
    expect(mixUp('חיה', 'yh')).toBeNull();
    expect(mixUp('חיה', 'ẖyh')).toBeNull(); // right
  });

  it('has a hint for every pair it can report, and none for other pairs', () => {
    const hints = copySections('look-alikes.md');
    expect(hints.map((h) => h.section).sort()).toEqual(mixUpPairs(letters, LOOK_ALIKES).sort());
    for (const h of hints) expect(h.text.trim()).not.toBe('');
  });

  it("can't see look-alikes written the same way", () => {
    expect(mixUp('טוב', 'tvv')).toBeNull(); // right
    expect(mixUp('ושמים', 'vshmym')).toBeNull(); // right: ם and מ are both m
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
      const { words: round } = startWordPractice(words.words, [], seeded(seed));
      expect(round).toHaveLength(WORDS_PER_SESSION);
      for (let i = 1; i < round.length; i++) {
        const [a, b] = [round[i - 1], round[i]];
        expect(a.letters.length).toBeLessThanOrEqual(b.letters.length);
        if (a.letters.length === b.letters.length) expect(a.count).toBeGreaterThanOrEqual(b.count);
      }
    }
  });

  it('asks each word once, missed or not', () => {
    let p = startWordPractice(words.words, [], seeded(5));
    const first = p.words[0];
    p = answerWord(p, false);
    expect(p.missed).toEqual([first.word]);
    while (!isRoundOver(p)) p = answerWord(p, true);
    expect(p.answered).toBe(WORDS_PER_SESSION);
    expect(p.missed).toEqual([first.word]);
    expect(answerWord(p, false)).toBe(p); // nothing left to answer
  });

  it('brings missed words back in the next round, until they are answered right', () => {
    let p = startWordPractice(words.words, [], seeded(5));
    const [a, b] = [p.words[0], p.words[1]];
    p = answerWord(answerWord(p, false), false);
    while (!isRoundOver(p)) p = answerWord(p, true);
    let missed = stillMissed([], p);
    expect(missed).toEqual([a.word, b.word]);

    // Next round: both are back. a is right this time, b wrong again.
    p = startWordPractice(words.words, missed, seeded(6));
    expect(p.words).toHaveLength(WORDS_PER_SESSION);
    expect(p.words).toEqual(expect.arrayContaining([a, b]));
    while (!isRoundOver(p)) p = answerWord(p, p.words[p.answered] !== b);
    missed = stillMissed(missed, p);
    expect(missed).toEqual([b.word]);
  });

  it('carries over only as many missed words as fit in a round, keeping the rest for later', () => {
    const missed = words.words.slice(0, WORDS_PER_SESSION + 3).map((w) => w.word);
    const p = startWordPractice(words.words, missed, seeded(1));
    expect(p.words.map((w) => w.word).sort()).toEqual(missed.slice(0, WORDS_PER_SESSION).sort());
    let done = p;
    while (!isRoundOver(done)) done = answerWord(done, true);
    expect(stillMissed(missed, done)).toEqual(missed.slice(WORDS_PER_SESSION));
  });

  it('plans the first two rounds to cover every letter and final form, easiest first', () => {
    const plan = plannedRounds(words.words);
    expect(plan).toHaveLength(2);
    const asked = plan.flatMap((r) => [...r.required, ...r.filler]);
    expect(asked).toHaveLength(2 * WORDS_PER_SESSION);
    expect(new Set(asked).size).toBe(asked.length);
    const every = new Set(words.words.flatMap((w) => w.letters.map((l) => l.letter)));
    const required = new Set(plan.flatMap((r) => r.required).flatMap((w) => w.letters.map((l) => l.letter)));
    expect([...every].filter((l) => !required.has(l))).toEqual([]);
    const longest = (r: (typeof plan)[0]) => Math.max(...[...r.required, ...r.filler].map((w) => w.letters.length));
    expect(longest(plan[0])).toBeLessThanOrEqual(longest(plan[1]));
  });

  it("keeps a planned round's required words when missed words come back, giving up filler instead", () => {
    const [, second] = plannedRounds(words.words);
    const missed = words.words.filter((w) => !second.required.includes(w) && !second.filler.includes(w)).slice(0, 4);
    const p = startWordPractice(words.words, missed.map((w) => w.word), seeded(1), WORDS_PER_SESSION, second);
    expect(p.words).toHaveLength(WORDS_PER_SESSION);
    expect(p.words).toEqual(expect.arrayContaining([...second.required, ...missed]));
  });

  it('ignores carried-over words that are no longer in the word bank', () => {
    const p = startWordPractice(words.words, ['זזזז'], seeded(1));
    expect(p.words).toHaveLength(WORDS_PER_SESSION);
  });
});

describe('pointed words', () => {
  it('each spell their word, with a transliteration for every syllable', () => {
    for (const [word, count, he, translit, needs] of POINTED_WORDS) {
      expect(nfc(he.split('|').join('')), word).toBe(nfc(word));
      expect(translit.split('-'), word).toHaveLength(he.split('|').length);
      expect(count).toBeGreaterThan(0);
      for (const n of needs ? needs.split(' ') : []) expect(['silent', 'shewa', 'doubling', 'mappiq', 'furtive', 'hatuf'], word).toContain(n);
    }
  });
});

describe('extended practice', () => {
  const bank = (id: string) => lessonsIn(buildCourse(course, content.letters)).find((l) => l.id === id)!;

  it('has a gloss for every pointed word, and a translation for every sentence', () => {
    for (const [word] of POINTED_WORDS) expect(GLOSSES[word], word).toBeTruthy();
    expect(Object.keys(GLOSSES).filter((w) => !POINTED_WORDS.some(([p]) => p === w))).toEqual([]);
    expect(Object.keys(TRANSLATIONS).filter((r) => !SENTENCES.some((s) => s.ref === r))).toEqual([]);
    // Each translation is of the words under its ref: if the generator splits a verse differently, this fails.
    for (const s of bank('reading-sentences').words) {
      expect(TRANSLATIONS[s.ref!]?.he, s.ref).toBe(s.word);
      expect(s.translation, s.ref).toBe(TRANSLATIONS[s.ref!].en);
    }
  });

  it('has each sentence once, even where the same words come again', () => {
    const seen = bank('reading-sentences').words.find((s) => s.word === nfc('וַיַּרְא אֱלֹהִים כִּי־טוֹב'))!;
    expect([seen.ref, seen.count]).toEqual(['Genesis 1:10b', 2]);
    expect(TRANSLATIONS['Genesis 1:18b']).toBeUndefined();
  });

  it("letters a verse's parts by where they fall, counting a part left out", () => {
    // Psalm 2:7: a part too short to keep, then one with יְהוָה, then this one.
    expect(SENTENCES.filter((s) => s.ref.startsWith('Psalm 2:7')).map((s) => s.ref)).toEqual(['Psalm 2:7c']);
  });

  it('never has a word twice in one bank', () => {
    // Practice tells words apart by how they're written, so a word written twice would get mixed up.
    const twice = (defs: typeof course): typeof course =>
      defs.map((s) => ({
        ...s,
        sections: twice(s.sections),
        lessons: s.lessons.map((l) => (l.id === 'reading-words' ? { ...l, words: [...l.words, l.words[0]] } : l)),
      }));
    expect(() => buildCourse(twice(course), content.letters)).toThrow(/reading-words: .* twice/);
  });

  it('plans its first rounds to cover every vowel sign', () => {
    for (const id of ['reading-words', 'reading-phrases-1', 'reading-phrases-2', 'reading-sentences']) {
      const words = bank(id).words;
      const plan = plannedRounds(words);
      const asked = plan.flatMap((r) => [...r.required, ...r.filler]);
      expect(new Set(asked.flatMap((w) => w.covers)), id).toEqual(new Set(words.flatMap((w) => w.covers)));
    }
  });

  it('calls a whole-word answer close when only how a sound is written is off', () => {
    const word = (w: string) => bank('reading-words').words.find((x) => x.word === nfc(w))!;
    expect(findSlips(word('הָאָרֶץ'), 'haarets')).toEqual(['apostrophe']);
    expect(findSlips(word('וַיֹּאמֶר'), 'vayomer')).toEqual(['doubling']);
    expect(findSlips(word('וְרוּחַ'), 'veruah')).toEqual(['h-dot']);
    expect(findSlips(word('הָיְתָה'), 'hayeta')).toEqual(['final-h']);
    expect(findSlips(word('הָיְתָה'), 'haieta')).toBeNull();
    expect(findSlips(word('הָאָרֶץ'), "ha'arets")).toBeNull();
    const phrase = bank('reading-phrases-1').words.find((p) => p.word === nfc('עַל־פְּנֵי תְהוֹם'))!;
    expect(findSlips(phrase, 'al pene tehom')).toBeNull();
    expect(findSlips(phrase, "'al pene tehom")).toEqual(['apostrophe']); // not written at the start of a word
    // ש read as Sin is a misreading, even next to an h that ẖ became.
    const nefesh = bank('reading-phrases-1').words.find((p) => p.translit === 'nefesh ẖayyah')!;
    expect(findSlips(nefesh, 'nefes ẖayya')).toBeNull();
    expect(findSlips(nefesh, 'nefesh haya')).toEqual(['final-h', 'h-dot', 'doubling']);
    expect(findSlips(nefesh, 'nefesh ẖayya')).toEqual(['final-h']);
    // Letter-by-letter practice has its own checks.
    expect(findSlips(wordItem({ word: 'ארץ', count: 1 }, table), 'rts')).toBeNull();
  });

  it('splits phrases by length: up to 10 letters, then 11 to 20', () => {
    const letters = (w: string) => Array.from(w).filter((c) => c >= 'א' && c <= 'ת').length;
    const short = bank('reading-phrases-1').words;
    const long = bank('reading-phrases-2').words;
    expect(short.length).toBeGreaterThan(20);
    expect(long.length).toBeGreaterThan(20);
    for (const p of short) expect(letters(p.word), p.word).toBeLessThanOrEqual(10);
    for (const p of long) expect(letters(p.word), p.word).toBeGreaterThan(10);
    for (const p of [...short, ...long]) expect(p.letters.length, p.word).toBeGreaterThanOrEqual(2);
  });

  it('takes a phrase with or without spaces and hyphens, and glosses each word', () => {
    const phrase = bank('reading-phrases-1').words.find((p) => p.word === nfc('עַל־פְּנֵי תְהוֹם'))!;
    expect(phrase.translit).toBe('al-pene tehom');
    for (const typed of ['al-pene tehom', 'al pene tehom', 'alpenetehom', ' Al-Pene  Tehom ']) expect(isRight(phrase, typed), typed).toBe(true);
    expect(isRight(phrase, 'al pene tehim')).toBe(false);
    expect(phrase.letters.map((l) => l.gloss)).toEqual(['upon the face of', 'the deep']);
  });

  it('shows a sentence with where it is from and its translation', () => {
    const first = bank('reading-sentences').words.find((s) => s.ref === 'Genesis 1:1')!;
    expect(first.translit).toBe("bereshit bara elohim et hashamayim ve'et ha'arets");
    expect(first.translation).toMatch(/^In the beginning/);
  });

  it('reads whole pointed words in one go, with their meaning', () => {
    const elohim = bank('reading-words').words.find((w) => w.word === nfc('אֱלֹהִים'))!;
    expect([elohim.translit, elohim.gloss]).toEqual(['elohim', 'God']);
    expect(isRight(elohim, 'elohim')).toBe(true);
    expect(isRight(elohim, 'e-lo-him')).toBe(true);
  });

  it('checks a pointed word whole and an unpointed one letter by letter, never mixed up', () => {
    const syllables = [{ he: 'אֱ', translit: 'e' }, { he: 'לֹ', translit: 'lo' }, { he: 'הִים', translit: 'him' }];
    expect(() => wordItem({ word: 'אֱלֹהִים', count: 1, syllables }, table)).toThrow(/answered whole/);
    expect(() => wordItem({ word: 'אלהים', count: 1 }, table, 'word')).toThrow(/needs its syllables/);
    expect(() => wordItem({ word: 'אֱלֹהִים', count: 1, syllables: syllables.slice(1) }, table, 'word')).toThrow(/don't spell it/);
  });
});
