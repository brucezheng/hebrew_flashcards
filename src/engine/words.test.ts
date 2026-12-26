import { describe, expect, it } from 'vitest';
import { copySections } from '../copy/content';
import { content } from '../data';
import { courseLetters, vowels } from '../data/alphabet';
import { LOOK_ALIKES, course } from '../data/course';
import { EXCEPTION_WORDS } from '../data/exceptionWords';
import { GENESIS_1 } from '../data/genesis1';
import { GLOSSES } from '../data/glosses';
import { PSALM_2 } from '../data/psalm2';
import { isMark, nfc, stripPoints } from './hebrew';
import { buildCourse, lessonsIn, RETRY_GAP as GAP } from './lessons';
import {
  areLookAlikes,
  MAX_READING_MS,
  MIN_RANKED_LETTERS,
  PLANNED_ROUNDS,
  WORDS_PER_SESSION,
  addReading,
  answerWord,
  perMinute,
  parseReadingTotals,
  readingRank,
  type Reading,
  type ReadingTotals,
  type WordPractice,
  asRead,
  findMixUp,
  findShapeReadings,
  hasVowels,
  isLetterQuestion,
  isReadLeftToRight,
  isRight,
  isRightWithVowels,
  mixUpPairs,
  isRoundOver,
  letterClusters,
  letterTable,
  mergeWordBanks,
  normalizeAnswer,
  pickWords,
  plannedRounds,
  readingsOf,
  readLetters as readAnswer,
  roundPlan,
  specialCharacters,
  startLetterPractice,
  startPageWords,
  startWordPractice,
  wordsInRound,
  wordItem,
  type WordItem,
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
const words = lessonsIn(buildCourse(course, courseLetters, vowels)).find((l) => l.id === 'transliteration')!;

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

  it('has a meaning for every word, shown after a right answer', () => {
    expect(words.words.filter((w) => !w.gloss?.trim()).map((w) => w.word)).toEqual([]);
    expect(words.words.find((w) => w.word === 'בראשית')?.gloss).toBe('in the beginning');
  });

  it('glosses only words in the banks (Letter Variants adds Psalm 1)', () => {
    const variants = lessonsIn(buildCourse(course, courseLetters, vowels)).find((l) => l.id === 'sight-reading-variants')!;
    const bank = new Set([...words.words, ...variants.words].map((w) => stripPoints(w.word)));
    expect(Object.keys(GLOSSES).filter((w) => !bank.has(w))).toEqual([]);
  });

  it('has notes on meanings only for words in the bank', () => {
    const bank = new Set(words.words.map((w) => w.word));
    const notes = copySections('word-notes.md');
    expect(notes.map((n) => n.section).filter((w) => !bank.has(w!))).toEqual([]);
    for (const n of notes) expect(n.text.trim()).not.toBe('');
    expect(notes.map((n) => n.section)).toContain('את');
  });
});

describe('transliterating a word', () => {
  it('reads each bare letter the way the lessons teach it', () => {
    expect(item('אלהים').translit).toBe("'lhym");
    expect(item('בראשית').translit).toBe("br'shyt"); // shown with each letter's first reading: ב b, bare ש sh
    expect(item('החשך').translit).toBe('hẖshkh'); // Final Kaf has one sound, kh
    expect(item('ערב').translit).toBe("'rb");
    expect(item('עץ').translit).toBe("'ts");
    expect(item('עוף').translit).toBe("'vf");
    expect(item('בקר').translit).toBe('bkr');
  });

  it('keeps the letters in reading order, with their names', () => {
    expect(item('טוב').letters.map((l) => [l.letter, l.name, readingsOf(l)])).toEqual([
      ['ט', 'Tet', ['t']],
      ['ו', 'Vav', ['v']],
      ['ב', 'Bet', ['b', 'v']],
    ]);
  });

  it('takes a letter with two sounds either way, as the lessons teach it', () => {
    const readings = (letter: string) => readingsOf(table.get(letter)!);
    expect(readings('ב')).toEqual(['b', 'v']);
    expect(readings('כ')).toEqual(['k', 'kh']);
    expect(readings('פ')).toEqual(['p', 'f']);
    expect(readings('ש')).toEqual(['sh', 's']);
    expect(readings('ך')).toEqual(['kh']); // the final forms have one sound
    expect(readings('ף')).toEqual(['f']);
    expect(readings('ג')).toEqual(['g']);
  });

  it('gives each letter the sound and the name the lessons teach', () => {
    const [bet, kaf, shin] = [table.get('ב')!, table.get('כ')!, table.get('ש')!];
    expect(bet.sound).toBe('b as in "boy" or v as in "vine"');
    expect(bet.hebrewName).toBe('בֵּית'.normalize('NFC'));
    expect(kaf.hebrewName).toBe('כַּף'.normalize('NFC')); // Kaf, not Khaf
    expect(shin.sound).toMatch(/^sh .* or s /);
    for (const l of table.values()) expect(l.sound && l.hebrewName).toBeTruthy();
  });

  it('rejects anything that is not a letter, bare or with a mark that has a card of its own', () => {
    expect(() => item('אֱלֹהִים')).toThrow(/"אֱ" isn't a Hebrew letter/);
    expect(() => item('על־פני')).toThrow();
  });

  it('reads Shin and Sin by their dot, one sound each', () => {
    const [shin, sin] = [item('שׁמים'), item('עשׂה')];
    expect(shin.letters.map((l) => l.letter)).toEqual(['שׁ', 'מ', 'י', 'ם'].map(nfc));
    expect(shin.translit).toBe('shmym');
    expect(isRight(shin, 'shmym')).toBe(true);
    expect(isRight(shin, 'smym')).toBe(false); // the dot says sh
    expect(sin.translit).toBe("'sh");
    expect(isRight(sin, "'sh")).toBe(true);
    expect(isRight(sin, "'shh")).toBe(false); // the dot says s
    expect(item('ראשית').letters[2].also).toEqual(['s']); // bare ש is still either
  });

  it('splits a word into its letters, each with its marks', () => {
    expect(letterClusters('שׁמים')).toEqual(['שׁ', 'מ', 'י', 'ם'].map(nfc));
    expect(letterClusters('בָּרָא')).toEqual(['בָּ', 'רָ', 'א'].map(nfc));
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
    expect(isRight(item('בראשית'), "pr'shyt")).toBe(false);
    expect(normalizeAnswer('ḤYH')).toBe('ẖyh');
  });

  it('takes either reading of a letter with two sounds', () => {
    for (const typed of ["br'shyt", "vr'shyt", "br'syt", "vr'syt"]) expect(isRight(item('בראשית'), typed)).toBe(true);
    for (const typed of ['ky', 'khy']) expect(isRight(item('כי'), typed)).toBe(true);
    for (const typed of ['pny', 'fny']) expect(isRight(item('פני'), typed)).toBe(true);
    for (const typed of ['bbt', 'bvt', 'vbt', 'vvt']) expect(isRight(item('בבת'), typed)).toBe(true); // each ב on its own
    expect(isRight(item('החשך'), 'hẖshk')).toBe(false); // Final Kaf is kh
    expect(isRight(item('עוף'), "'vp")).toBe(false); // Final Pe is f
  });

  it('notices vowels, which no letter is written with', () => {
    expect(hasVowels('et')).toBe(true);
    expect(hasVowels('Elohim')).toBe(true);
    expect(hasVowels("'t")).toBe(false);
    expect(hasVowels('ẖshkh')).toBe(false);
    for (const w of words.words) expect(hasVowels(w.translit)).toBe(false);
  });

  it('spots a word read aloud: right apart from vowels', () => {
    const aloud = (word: string, typed: string) => isRightWithVowels(item(word), typed);
    expect(aloud('טוב', 'tov')).toBe(true); // ו read as o
    expect(aloud('אלהים', 'Elohim')).toBe(true); // א silent, י read as i
    expect(aloud('בראשית', 'bereshit')).toBe(true);
    expect(aloud('בראשית', 'vereshit')).toBe(true);
    expect(aloud('שמים', 'shamayim')).toBe(true);
    expect(aloud('את', 'et')).toBe(true);
    expect(aloud('ארץ', "'erets")).toBe(true);
  });

  it('spots a word read left to right', () => {
    const backwards = (word: string, typed: string) => isReadLeftToRight(item(word), typed);
    expect(backwards('אלהים', "myhl'")).toBe(true); // each letter as written, the order reversed
    expect(backwards('בראשית', "tyhs'rv")).toBe(false); // characters reversed, not letters: sh is still sh
    expect(backwards('בראשית', "tysh'rv")).toBe(true);
    expect(backwards('בראשית', "tysh'rb")).toBe(true); // ב either way
    expect(backwards('ארץ', "tsr'")).toBe(true);
    expect(backwards('אלהים', "'lhym")).toBe(false); // right
    expect(backwards('אלהים', "myh'")).toBe(false); // a letter left out too
    expect(backwards('ו', 'v')).toBe(false); // one letter has no order
  });

  it('never takes a right answer as backwards, even when the word reads the same both ways', () => {
    for (const w of words.words) expect(isReadLeftToRight(w, w.translit)).toBe(false);
  });

  it('checks an answer with vowels as usual when a letter is misread too', () => {
    const aloud = (word: string, typed: string) => isRightWithVowels(item(word), typed);
    expect(aloud('חיה', 'hayah')).toBe(false); // ח read as h
    expect(aloud('טוב', 'tav')).toBe(false); // ו isn't a
    expect(aloud('טוב', 'to')).toBe(false); // ב left out
    expect(aloud('טוב', 'tvv')).toBe(false); // no vowels: just right
    expect(aloud('טוב', 'tavv')).toBe(true); // a vowel added, every letter there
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

describe('reading an answer letter by letter', () => {
  // As the practice passes them: every letter, each with all its readings.
  const readable = [...table.values()];
  const readLetters = (word: WordItem, typed: string) => readAnswer(word, typed, readable);
  const read = (word: string, typed: string) => readLetters(item(word), typed).map((r) => [r.letter.letter, r.typed, r.right]);
  const missed = (word: string, typed: string) =>
    readLetters(item(word), typed)
      .filter((r) => !r.right)
      .map((r) => r.letter.letter);

  it('marks every letter right in a right answer', () => {
    expect(read('אלהים', "'lhym")).toEqual([
      ['א', "'", true],
      ['ל', 'l', true],
      ['ה', 'h', true],
      ['י', 'y', true],
      ['ם', 'm', true],
    ]);
    expect(missed('בראשית', "VR’SHYT")).toEqual([]); // compared the way isRight compares
    expect(missed('בראשית', "br'syt")).toEqual([]); // ב as b, ש as s: both right
  });

  it('shows the word as the answer read it', () => {
    const shown = (word: string, typed: string) => asRead(readLetters(item(word), typed));
    expect(shown('בראשית', "vr'syt")).toBe("vr'syt"); // right: just as typed
    expect(shown('בראשית', 'vrshyt')).toBe("vr'shyt"); // the letters read right as typed, the alef filled in
    expect(shown('טוב', '')).toBe('tvb'); // nothing typed: each letter's first reading
  });

  it('finds the letter read as something else', () => {
    expect(read('אלהים', "'lkym")[2]).toEqual(['ה', 'k', false]);
    expect(missed('חיה', 'hyh')).toEqual(['ח']); // ẖ typed as h
    expect(missed('ושמים', 'vchmym')).toEqual(['ש']); // one of sh's two characters
    expect(missed('החשך', 'hẖshk')).toEqual(['ך']);
  });

  it('takes a letter read as another whole letter over letters read as nothing like one', () => {
    expect(read('על', 'tsl')).toEqual([
      ['ע', 'ts', false], // Ayin read as Tsade
      ['ל', 'l', true], // not ע as t and ל as sl
    ]);
    expect(missed('עץ', 'tsts')).toEqual(['ע']);
    expect(missed('ארץ', "'rt")).toEqual(['ץ']);
    expect(missed('בראשית', "pr'shyt")).toEqual(['ב']); // read as Pe
  });

  it('finds a letter left out, with nothing typed for it', () => {
    expect(read('אלהים', 'lhym')[0]).toEqual(['א', '', false]);
    expect(missed('שמים', 'shmm')).toEqual(['י']);
    expect(missed('ויאמר', "v'mr")).toEqual(['י']);
  });

  it('puts extra characters with the letter beside them', () => {
    expect(read('טוב', 'tvvx')[2]).toEqual(['ב', 'vx', false]);
    expect(missed('טוב', 'xtvv')).toEqual(['ט']);
  });

  it('leaves vowels out, since no letter is written with one', () => {
    expect(read('חיה', 'hayah')).toEqual([
      ['ח', 'h', false],
      ['י', 'y', true],
      ['ה', 'h', true],
    ]);
  });

  it('reads none of the letters in an empty answer', () => {
    expect(readLetters(item('ארץ'), '').map((r) => [r.typed, r.right])).toEqual([
      ['', false],
      ['', false],
      ['', false],
    ]);
  });

  it('agrees with isRight', () => {
    for (const [word, typed] of [['אלהים', "'lhym"], ['אלהים', 'lhym'], ['חיה', 'ẖyh'], ['עץ', "'tz"]]) {
      expect(readLetters(item(word), typed).every((r) => r.right)).toBe(isRight(item(word), typed));
    }
  });
});

describe('look-alike mix-ups', () => {
  const letters = [...letterTable(courseLetters).values()];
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
    expect(mixUp('ברא', "kr'")).toEqual(['ב', 'כ']); // either reading of the look-alike
    expect(mixUp('ברא', "khr'")).toEqual(['ב', 'כ']);
    expect(mixUp('טוב', 'tvk')).toEqual(['ב', 'כ']);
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

  it('spots Shin read as Sin, and Sin as Shin', () => {
    expect(mixUp('עשׂה', "'shh")).toEqual(['שׂ', 'שׁ'].map(nfc));
    expect(mixUp('שׁמים', 'smym')).toEqual(['שׁ', 'שׂ'].map(nfc));
  });

  it("can't see look-alikes written the same way", () => {
    expect(mixUp('טוב', 'tvv')).toBeNull(); // right
    expect(mixUp('ושמים', 'vshmym')).toBeNull(); // right: ם and מ are both m
    expect(mixUp('כי', 'ky')).toBeNull(); // right: k is Kaf's as well as Kof's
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

  it('brings up rare words more with the cube root than the square root', () => {
    const bank = words.words;
    const times = (root: number) => {
      const seen = new Map<string, number>();
      for (let seed = 1; seed <= 400; seed++) for (const w of pickWords(bank, WORDS_PER_SESSION, seeded(seed), root)) seen.set(w.word, (seen.get(w.word) ?? 0) + 1);
      return seen;
    };
    const [square, cube] = [times(2), times(3)];
    const rare = (seen: Map<string, number>) => bank.filter((w) => w.count === 1).reduce((n, w) => n + (seen.get(w.word) ?? 0), 0);
    expect(cube.get('אלהים')!).toBeLessThan(square.get('אלהים')!);
    expect(rare(cube)).toBeGreaterThan(rare(square));
  });

  it('starts with short, common words and works up to longer ones', () => {
    for (let seed = 1; seed <= 50; seed++) {
      const { words: round } = startWordPractice(words.words, seeded(seed));
      expect(round).toHaveLength(WORDS_PER_SESSION);
      for (let i = 1; i < round.length; i++) {
        const [a, b] = [round[i - 1], round[i]];
        expect(a.letters.length).toBeLessThanOrEqual(b.letters.length);
        if (a.letters.length === b.letters.length) expect(a.count).toBeGreaterThanOrEqual(b.count);
      }
    }
  });

  it('takes the answer it shows for every word a sight reading can ask, so a word asked again can always be read right', () => {
    const all = lessonsIn(buildCourse(course, courseLetters, vowels));
    const asked = [
      ...all.flatMap((l) => l.words),
      ...all.flatMap((l) => l.exercises.flat().flatMap((e) => (e.kind === 'words' ? e.words : []))),
    ];
    expect(asked.length).toBeGreaterThan(1000);
    expect(asked.filter((w) => !isRight(w, w.translit)).map((w) => w.word)).toEqual([]);
  });

  it('asks each word once when every one is read right', () => {
    let p = startWordPractice(words.words, seeded(5));
    while (!isRoundOver(p)) p = answerWord(p, true, GAP);
    expect(p.answered).toBe(WORDS_PER_SESSION);
    expect(answerWord(p, false, GAP)).toBe(p); // nothing left to answer
  });

  it('brings a missed word back a few words later, adding one to the total, until it is read right', () => {
    let p = startWordPractice(words.words, seeded(5));
    const first = p.words[0].word;
    const at = (from: number) => p.words.findIndex((w, i) => i >= from && w.word === first);
    p = answerWord(p, false, GAP);
    expect(p.words).toHaveLength(WORDS_PER_SESSION + 1);
    expect(at(1)).toBe(1 + GAP);
    expect(p.kinds[1 + GAP]).toBe('word-again');
    // Missed again when it comes back: back again, as many words later.
    while (p.answered < 1 + GAP) p = answerWord(p, true, GAP);
    p = answerWord(p, false, GAP);
    expect(at(2 + GAP)).toBe(2 + 2 * GAP);
    while (!isRoundOver(p)) p = answerWord(p, p.words[p.answered].word !== first || p.answered > 2 + GAP, GAP);
    expect(p.answered).toBe(WORDS_PER_SESSION + 2);
  });

  it('brings a word missed near the end back after the letters waiting, so it is not asked again straight away', () => {
    let p = startPageWords([item('אלהים'), item('טוב')]);
    p = answerWord(p, true, GAP, 1000);
    const [tet, vav] = item('טוב').letters;
    p = answerWord(p, false, GAP, 1000, [tet, vav]); // טוב, its ט and ו misread
    expect(p.words.map((w) => w.word)).toEqual(['אלהים', 'טוב', 'ט', 'ו', 'טוב']);
    expect(p.kinds).toEqual(['word', 'word', 'letter-again', 'letter-again', 'word-again']);
    expect(isLetterQuestion(p)).toBe(true);
  });

  it("counts each word once: one asked again adds nothing to the reading", () => {
    let p = startPageWords([item('אלהים'), item('טוב')]);
    p = answerWord(p, false, GAP, 1000); // אלהים, comes back after טוב
    p = answerWord(p, true, GAP, 1000); // טוב
    p = answerWord(p, true, GAP, 200); // אלהים again
    expect(isRoundOver(p)).toBe(true);
    expect(p.reading).toEqual({ words: 2, letters: 5 + 3, ms: 2000 });
  });

  it('adds up the words and letters read and the time spent reading them, right or not', () => {
    let p = startWordPractice(words.words, seeded(5));
    const [a, b, c] = p.words;
    expect(p.reading).toEqual({ words: 0, letters: 0, ms: 0 });
    p = answerWord(p, true, GAP, 4000);
    p = answerWord(p, false, GAP, 6000); // a miss is still reading
    p = answerWord(p, false, GAP); // I don't know: nothing read
    expect(p.reading).toEqual({ words: 2, letters: a.letters.length + b.letters.length, ms: 10000 });
    expect(c.letters.length).toBeGreaterThan(0);
    p = answerWord(p, true, GAP, 60 * 60 * 1000); // left on screen for an hour
    expect(p.reading.ms).toBe(10000 + MAX_READING_MS);
  });

  describe('letters missed in a word', () => {
    // A round of two words: אלהים, then טוב.
    const start = () => startPageWords([item('אלהים'), item('טוב')]);
    const letters = (p: WordPractice) => p.words.filter((_, i) => p.kinds[i] === 'letter-again').map((w) => w.word);
    const [alef, , he] = item('אלהים').letters;

    it('come back at the end of the round, each on its own', () => {
      let p = answerWord(start(), false, GAP, 1000, [he, alef]);
      expect(letters(p)).toEqual(['ה', 'א']);
      // The total grows by one for each, and one for the word itself, which comes back after them.
      expect(p.words.map((w) => w.word)).toEqual(['אלהים', 'טוב', 'ה', 'א', 'אלהים']);
      expect(p.words[2]).toEqual({ word: 'ה', count: 0, letters: [he], translit: 'h' });
      p = answerWord(p, true, GAP, 1000); // טוב
      expect(isLetterQuestion(p)).toBe(true);
      expect(isRoundOver(p)).toBe(false);
    });

    it("aren't added twice while waiting, and a letter missed again comes back again", () => {
      let p = answerWord(start(), false, GAP, 1000, [he, he]);
      p = answerWord(p, false, GAP, 1000, [he, ...item('טוב').letters]); // ה already waiting
      expect(letters(p)).toEqual(['ה', 'ט', 'ו', 'ב']);
      expect(p.words.map((w) => w.word)).toEqual(['אלהים', 'טוב', 'ה', 'אלהים', 'ט', 'טוב', 'ו', 'ב']);
      p = answerWord(p, false, GAP, 1000); // ה on its own, missed again
      expect(letters(p)).toEqual(['ה', 'ט', 'ו', 'ב', 'ה']);
      while (!isRoundOver(p)) p = answerWord(p, true, GAP, 1000);
      expect(p.answered).toBe(9); // 2 words, each asked again, and 5 letters
    });

    it("don't count towards the reading: they were read in the word already", () => {
      let p = answerWord(start(), false, GAP, 1000, [he]);
      p = answerWord(p, true, GAP, 1000); // טוב
      p = answerWord(p, true, GAP, 500); // ה
      expect(p.reading).toEqual({ words: 2, letters: 5 + 3, ms: 2000 });
    });
  });

  it('works out letters a minute', () => {
    expect(perMinute({ words: 10, letters: 35, ms: 20 * 60 * 1000 })).toBe(2);
    expect(perMinute({ words: 10, letters: 30, ms: 90 * 1000 })).toBe(20);
    expect(perMinute({ words: 0, letters: 0, ms: 0 })).toBeNull(); // every word was I don't know
  });

  describe('reading over many rounds', () => {
    const minute = 60 * 1000;
    // A round of 10 words read at `perMinute` letters a minute.
    const round = (perMinute: number, letters = 30) => ({ words: 10, letters, ms: (letters / perMinute) * minute });
    const after = (...rates: number[]) => rates.reduce<ReadingTotals | undefined>((t, r) => addReading(t, round(r)), undefined);

    it('adds every round to the totals and keeps the three fastest', () => {
      const totals = after(20, 35, 25, 40, 30);
      expect(totals?.words).toBe(50);
      expect(totals?.letters).toBe(150);
      expect(totals?.best.map(Math.round)).toEqual([40, 35, 30]);
    });

    it('ranks a round among the fastest before it', () => {
      const totals = after(20, 30, 40);
      expect(readingRank(totals, round(45))).toBe(1); // best
      expect(readingRank(totals, round(35))).toBe(2);
      expect(readingRank(totals, round(25))).toBe(3);
      expect(readingRank(totals, round(15))).toBeNull(); // not in the top three
      expect(readingRank(totals, round(40))).toBe(1); // ties the best
    });

    it('needs an earlier round to compare with', () => {
      expect(readingRank(undefined, round(30))).toBeNull(); // a first round isn't a best yet
      expect(readingRank(after(20), round(30))).toBe(1);
      expect(readingRank(after(20), round(10))).toBe(2); // 2nd of 2
    });

    it("doesn't rank a round too short to say much", () => {
      const short = round(500, MIN_RANKED_LETTERS - 1); // one word, then I don't know
      expect(readingRank(after(20), short)).toBeNull();
      const totals = addReading(after(20), short);
      expect(totals.best.map(Math.round)).toEqual([20]); // not kept among the fastest
      expect(totals.letters).toBe(30 + MIN_RANKED_LETTERS - 1); // but still read
    });

    it('counts a count that went bad as 0, instead of spoiling the totals', () => {
      // A round started under an older version had no word count; JSON saves NaN as null.
      const old = { letters: 30, ms: minute } as Reading;
      const spoiled = addReading(after(20), old);
      expect(spoiled.words).toBe(10);
      expect(spoiled.letters).toBe(60);
      const fromStorage = { words: null, letters: 86, best: [83, null] } as unknown as ReadingTotals;
      expect(addReading(fromStorage, round(30))).toEqual({ words: 10, letters: 116, best: [83, 30] });
    });

    it("adds up a syllable splitting practice's syllables, and keeps them when read back", () => {
      const split = (words: number, syllables: number): Reading => ({ words, letters: 0, ms: minute, syllables });
      const totals = addReading(addReading(undefined, split(25, 70)), split(25, 64));
      expect(totals).toEqual({ words: 50, letters: 0, best: [70, 64], syllables: 134 }); // its speed is syllables a minute
      expect(perMinute(split(25, 70))).toBe(70);
      expect(perMinute(split(0, 0))).toBeNull();
      expect(readingRank(totals, split(25, 80))).toBe(1);
      expect(readingRank(totals, split(25, 66))).toBe(2);
      expect(addReading(undefined, round(30))).not.toHaveProperty('syllables'); // a sight reading has none
      expect(parseReadingTotals(totals)).toEqual(totals);
      expect(parseReadingTotals({ ...totals, syllables: 'lots' })).toEqual({ words: 50, letters: 0, best: [70, 64] });
    });

    it('reads totals back only if they make sense', () => {
      expect(parseReadingTotals({ words: 3, letters: 9, best: [10, 30] })).toEqual({ words: 3, letters: 9, best: [30, 10] });
      expect(parseReadingTotals({ words: 3, letters: 9, best: [1, 2, 3, 4] })?.best).toEqual([4, 3, 2]);
      expect(parseReadingTotals({ words: '3', letters: 9, best: [] })).toBeUndefined();
      expect(parseReadingTotals({ words: 3, letters: 9, best: [null] })).toBeUndefined();
      expect(parseReadingTotals(null)).toBeUndefined();
    });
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

  describe("shuffled, as in Sight Reading Letter Variants", () => {
    const variants = lessonsIn(buildCourse(course, courseLetters, vowels)).find((l) => l.id === 'sight-reading-variants')!;
    const size = variants.rounds!.size!;
    const length = (ws: WordItem[]) => ws.reduce((n, w) => n + w.letters.length, 0) / ws.length;

    it("doesn't start every round with its shortest words", () => {
      const firsts = new Set<string>();
      let shortestFirst = 0;
      for (let seed = 1; seed <= 50; seed++) {
        const { words: round } = startWordPractice(variants.words, seeded(seed), size, undefined, { order: 'shuffled' });
        expect(round).toHaveLength(size);
        expect(new Set(round).size).toBe(size);
        firsts.add(round[0].word);
        if (round[0].letters.length === Math.min(...round.map((w) => w.letters.length))) shortestFirst++;
      }
      expect(firsts.size).toBeGreaterThan(20);
      expect(shortestFirst).toBeLessThan(25);
    });

    it('plans the first two rounds to cover every letter, without giving the first the short words', () => {
      const plan = plannedRounds(variants.words, PLANNED_ROUNDS, size, { order: 'shuffled', fresh: variants.rounds!.fresh });
      const asked = plan.map((r) => [...r.required, ...r.filler]);
      expect(asked.map((r) => r.length)).toEqual([size, size]);
      expect(new Set(asked.flat()).size).toBe(2 * size);
      const every = new Set(variants.words.flatMap((w) => w.letters.map((l) => l.letter)));
      const required = new Set(plan.flatMap((r) => r.required).flatMap((w) => w.letters.map((l) => l.letter)));
      expect([...every].filter((l) => !required.has(l))).toEqual([]);
      expect(Math.abs(length(asked[0]) - length(asked[1]))).toBeLessThan(0.5);
      const counts = (ws: WordItem[]) => ws.reduce((n, w) => n + w.count, 0);
      expect(Math.abs(counts(asked[0]) - counts(asked[1]))).toBeLessThan(0.1 * counts(asked.flat()));
      // Easiest first, the first round would get the short half.
      const easy = plannedRounds(variants.words, PLANNED_ROUNDS, size).map((r) => [...r.required, ...r.filler]);
      expect(length(easy[1]) - length(easy[0])).toBeGreaterThan(1);
    });

    it("asks 20 of Psalm 1's new words in the two rounds that complete it, spread over both and over their lengths", () => {
      const fresh = variants.rounds!.fresh!;
      expect(fresh.words).toHaveLength(42);
      expect(fresh.count).toBe(20);
      const plan = plannedRounds(variants.words, PLANNED_ROUNDS, size, { order: 'shuffled', fresh }).map((r) => [...r.required, ...r.filler]);
      const isFresh = (w: WordItem) => fresh.words.includes(w.word);
      expect(plan.flat().filter(isFresh)).toHaveLength(20);
      for (const r of plan) expect(r.filter(isFresh).length).toBeGreaterThanOrEqual(8);
      const lengths = new Set(plan.flat().filter(isFresh).map((w) => w.letters.length));
      expect(lengths.size).toBeGreaterThanOrEqual(4);
      // Without it, only the few common ones make it in.
      const without = plannedRounds(variants.words, PLANNED_ROUNDS, size, { order: 'shuffled' }).flatMap((r) => [...r.required, ...r.filler]);
      expect(without.filter(isFresh).length).toBeLessThan(5);
    });
  });
});

describe('Sight Reading Vowels 2', () => {
  const lesson = lessonsIn(buildCourse(course, courseLetters, vowels)).find((l) => l.id === 'sight-reading-vowels-2')!;
  const rounds = lesson.rounds!;
  const early = rounds.early!;

  it('splits the exceptions over its first four rounds, before the lesson is complete', () => {
    expect(early.map((round) => round.length)).toEqual([4, 4, 4, 4]);
    expect(new Set(early.flat()).size).toBe(EXCEPTION_WORDS.length);
    expect(early.length).toBeLessThan(rounds.toComplete);
  });

  it('gives each early round a mix of exceptions, not one kind', () => {
    // EXCEPTION_WORDS lists them by kind; dealing them in turn spreads each kind out.
    // Each round gets one of the four כָל words (a kamats katan), and the rest are furtive Patahs or the divine name.
    expect(early.map((round) => round.filter((w) => /כ[\u05B8\u05C7]/.test(w)).length)).toEqual([1, 1, 1, 1]);
  });

  it('asks each early round its exceptions, and plans nothing after them', () => {
    early.forEach((words, i) => {
      const plan = roundPlan(lesson.words, i, rounds)!;
      expect(plan.required.map((w) => w.word).sort()).toEqual([...words].sort());
      const round = startWordPractice(lesson.words, Math.random, wordsInRound(i), plan, { order: rounds.order, root: rounds.frequencyRoot });
      expect(words.every((w) => round.words.some((item) => item.word === w))).toBe(true);
      expect(new Set(round.words).size).toBe(round.words.length);
    });
    expect(roundPlan(lesson.words, early.length, rounds)).toBeUndefined();
    // Bad saved data: still a round, with no plan.
    for (const bad of [-1, 1.5, NaN]) expect(roundPlan(lesson.words, bad, rounds)).toBeUndefined();
  });
});

describe('letters practice (Sight Reading Letters)', () => {
  const letters = lessonsIn(buildCourse(course, courseLetters, vowels)).find((l) => l.id === 'sight-reading-letters')!;

  it('asks every letter and final form each round, in a different order', () => {
    const all = letters.words.map((w) => w.word).sort();
    expect(all).toHaveLength(27);
    const first = startLetterPractice(letters.words, seeded(1));
    const second = startLetterPractice(letters.words, seeded(2));
    expect(first.words.map((w) => w.word).sort()).toEqual(all);
    expect(second.words.map((w) => w.word).sort()).toEqual(all);
    expect(first.words.map((w) => w.word)).not.toEqual(second.words.map((w) => w.word));
  });

  it('asks each one as a letter on its own, and reads no words', () => {
    let p = startLetterPractice(letters.words, seeded(1));
    expect(p.kinds.every((k) => k === 'letter')).toBe(true);
    const missed = p.words[0];
    p = answerWord(p, false, GAP, 1000);
    // A missed letter comes back at the end of the round, still a letter on its own.
    expect(p.words.at(-1)?.word).toBe(missed.word);
    expect(p.kinds.at(-1)).toBe('letter-again');
    while (!isRoundOver(p)) {
      expect(isLetterQuestion(p)).toBe(true);
      p = answerWord(p, true, GAP, 1000);
    }
    // Each letter counts once: the one asked again adds nothing.
    expect(p.answered).toBe(28);
    expect(p.reading).toMatchObject({ words: 0, letters: 27, ms: 27000 });
  });
});

describe('round sizes', () => {
  it('start at 10 words, then 15 after 2 rounds, 20 after 5 and 25 after 10', () => {
    const sizes = Array.from({ length: 13 }, (_, done) => wordsInRound(done));
    expect(sizes).toEqual([10, 10, 15, 15, 15, 20, 20, 20, 20, 20, 25, 25, 25]);
    expect(wordsInRound(100)).toBe(25);
  });

  it('start a normal first round from a saved count that is not a count (NaN, below 0)', () => {
    for (const bad of [NaN, -1, -Infinity]) expect(wordsInRound(bad)).toBe(WORDS_PER_SESSION);
    expect(wordsInRound(Infinity)).toBe(WORDS_PER_SESSION);
  });

  it('keep the planned rounds at their planned size', () => {
    for (let done = 0; done < PLANNED_ROUNDS; done++) expect(wordsInRound(done)).toBe(WORDS_PER_SESSION);
  });

  it('give a bigger round that many words', () => {
    const p = startWordPractice(words.words, seeded(4), wordsInRound(10));
    expect(p.words).toHaveLength(25);
    expect(new Set(p.words.map((w) => w.word)).size).toBe(25);
  });
});

describe('areLookAlikes', () => {
  it('is for two letters, or two vowel marks, in the same group', () => {
    expect(areLookAlikes('ח', 'ה', LOOK_ALIKES)).toBe(true);
    expect(areLookAlikes('ה', 'ח', LOOK_ALIKES)).toBe(true);
    expect(areLookAlikes(nfc('שׂ'), nfc('שׁ'), LOOK_ALIKES)).toBe(true);
    expect(areLookAlikes('ָ', 'ַ', LOOK_ALIKES)).toBe(true);
    expect(areLookAlikes('ח', 'ל', LOOK_ALIKES)).toBe(false);
    // Each looks like Dalet or Kaf, but not like the other's look-alikes.
    expect(areLookAlikes('ר', 'כ', LOOK_ALIKES)).toBe(false);
  });
});
