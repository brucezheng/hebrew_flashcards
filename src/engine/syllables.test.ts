import { describe, expect, it } from 'vitest';
import { courseLetters, vowels } from '../data/alphabet';
import { VOWEL_WORDS } from '../data/vowelWords';
import { nfc } from './hebrew';
import { pointedWordItem } from './pointedWords';
import { advanceSplit, slideOf, SLIDES_A_ROUND, doubledQuestion, hasDoubled, hasSheva, isDoubled, isHardened, isSettled, isUntouched, SPLIT_ROUND_SIZE, splitRound, splitTopic, isVocal, shevaQuestion, shevaIn, shevaReason, markOpenClosed, markSplit, splitPlaces, syllableEnd, splitTranslit, splitWord, startSplitPractice, syllablesIn, through, type SplitWord } from './syllables';
import { letterTable } from './words';
import { course } from '../data/course';
import { buildCourse, lessonsIn } from './lessons';

const table = letterTable(courseLetters, new Set(['ב', 'כ', 'פ']));
/** A word from Sight Reading Vowels' bank, ready to split. */
const word = (w: string): SplitWord => {
  const entry = VOWEL_WORDS.find((x) => nfc(x.word) === nfc(w));
  if (!entry) throw new Error(`${w} isn't in the bank`);
  return splitWord(pointedWordItem(entry, table, vowels, { everyMark: true }));
};
const reads = splitTranslit;
/** A repeatable stand-in for Math.random. */
function seeded(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/** Open or closed, as `o o c`. */
const kinds = (w: SplitWord) => syllablesIn(w).map((s) => (s.closed ? 'c' : 'o')).join(' ');

describe('splitting a word into syllables', () => {
  it('starts a syllable at every letter with a vowel', () => {
    expect(reads(word('הָאָרֶץ'))).toBe("ha-'a-rets");
    expect(kinds(word('הָאָרֶץ'))).toBe('o o c');
    expect(reads(word('אָדָם'))).toBe('a-dam');
    expect(reads(word('עֶרֶב'))).toBe('e-rev');
    expect(reads(word('הָרֹמֶשֶׂת'))).toBe('ha-ro-me-set');
    expect(kinds(word('הָרֹמֶשֶׂת'))).toBe('o o o c');
  });

  it('keeps a silent Alef in the syllable before it, which stays open', () => {
    expect(reads(word('בָּרָא'))).toBe('ba-ra');
    expect(kinds(word('בָּרָא'))).toBe('o o');
    expect(word('בָּרָא').parts[2].role).toBe('silent');
  });

  it('reads a vowel letter as part of its syllable, and the letter before Holam vav or Shuruk as starting one', () => {
    expect(reads(word('טוֹב'))).toBe('tov');
    expect(kinds(word('טוֹב'))).toBe('c');
    expect(reads(word('הָאוֹר'))).toBe("ha-'or");
    expect(reads(word('תֹהוּ'))).toBe('to-hu');
    expect(kinds(word('תֹהוּ'))).toBe('o o');
    expect(reads(word('שֵׁנִי'))).toBe('she-ni');
    expect(kinds(word('שֵׁנִי'))).toBe('o o');
    expect(reads(word('גוֹיִם'))).toBe('go-yim');
    expect(reads(word('עָשָׂה'))).toBe('a-sa');
    expect(kinds(word('עָשָׂה'))).toBe('o o');
  });

  it('gives וּ "and" at the start of a word a syllable of its own', () => {
    expect(reads(word('וּבֵין'))).toBe('u-ven');
  });

  it('splits only where a split was picked', () => {
    expect(reads(word('הָאָרֶץ'), [])).toBe("ha'arets");
    expect(reads(word('הָאָרֶץ'), [3, 1])).toBe("ha-'are-ts");
  });
});

describe('marking a split', () => {
  const haarets = word('הָאָרֶץ'); // splits at 1 and 2

  it('is right with every split and no others', () => {
    expect(markSplit(haarets, [2, 1])).toEqual({ mark: 'right', notes: [] });
  });

  it('is close with one split missing, one too many, or one a letter off', () => {
    expect(markSplit(haarets, [1]).mark).toBe('close');
    expect(markSplit(haarets, [1, 2, 3]).mark).toBe('close');
    expect(markSplit(haarets, [1, 3]).mark).toBe('close');
  });

  it('is a miss further off than that', () => {
    expect(markSplit(haarets, []).mark).toBe('miss');
    expect(markSplit(word('הָרֹמֶשֶׂת'), [1]).mark).toBe('miss');
  });

  it('says why each split is off, in reading order', () => {
    const { notes } = markSplit(haarets, [1, 3]);
    expect(notes.map((n) => [n.kind, n.at, n.part.role])).toEqual([
      ['missing', 2, 'vowel'],
      ['extra', 3, 'closing'],
    ]);
    expect(markSplit(word('טוֹב'), [1]).notes[0].part.role).toBe('vowel-letter');
    expect(markSplit(word('בָּרָא'), [1, 2]).notes[0].part.role).toBe('silent');
  });

  it('takes nothing split, before anything has been, as the task misread', () => {
    expect(isUntouched(haarets, [], false)).toBe(true);
    expect(isUntouched(haarets, [], true)).toBe(false);
    expect(isUntouched(word('טוֹב'), [], false)).toBe(false);
  });
});

describe('a doubled letter', () => {
  const hammayim = word('הַמַּיִם'); // splits through the Mem, and at 2
  const forms = (w: SplitWord) => syllablesIn(w).map((s) => s.form);

  it('shows its dagesh, reads double, and closes one syllable and starts the next', () => {
    expect(hammayim.word).toBe(nfc('הַמַּיִם'));
    expect(hammayim.translit).toBe('hammayim');
    expect(hammayim.breaks).toEqual([through(1), 2]);
    expect(reads(hammayim)).toBe('ham-ma-yim');
    expect(kinds(hammayim)).toBe('c o c');
    expect(forms(hammayim)).toEqual(['הַמ', 'מַ', 'יִם'].map(nfc));
    expect(forms(word('בַּיּוֹם'))).toEqual(['בַּי', 'יוֹם'].map(nfc));
    expect(kinds(word('חַיָּה'))).toBe('c o');
  });

  it('keeps its hard sound in both halves, and its shin dot, whose sh is written once in the word', () => {
    expect(forms(word('אַפּוֹ'))).toEqual(['אַפּ', 'פּוֹ'].map(nfc));
    expect(reads(word('אַפּוֹ'))).toBe('ap-po');
    expect(forms(word('הַשָּׁמַיִם'))[0]).toBe(nfc('הַשׁ'));
    expect(word('הַשָּׁמַיִם').translit).toBe('hashamayim');
    expect(reads(word('הַשָּׁמַיִם'))).toBe('hash-sha-ma-yim');
  });

  it('is only a letter whose dagesh follows a vowel, though any with a dagesh can be split', () => {
    const baarets = word('בָּאָרֶץ');
    expect(reads(baarets)).toBe("ba-'a-rets");
    expect(hasDoubled([baarets])).toBe(false);
    expect(hasDoubled([baarets, hammayim])).toBe(true);
    expect(splitPlaces(baarets, true)).toEqual([through(0), 1, 2, 3]);
    expect(splitPlaces(hammayim, true)).toEqual([1, through(1), 2, 3]);
    expect(splitPlaces(hammayim, false)).toEqual([1, 2, 3]);
    // The dot of Shuruk isn't a dagesh, nor is a final He's.
    expect(word('תֹהוּ').parts.some((p) => p.dagesh)).toBe(false);
  });

  it('gets one note, on what was done with it', () => {
    const kindsOf = (w: SplitWord, picked: number[]) => markSplit(w, picked).notes.map((n) => [n.kind, n.at]);
    expect(markSplit(hammayim, [2, through(1)])).toEqual({ mark: 'right', notes: [] });
    expect(kindsOf(hammayim, [2])).toEqual([['missing-doubled', 1]]);
    expect(kindsOf(hammayim, [1, 2])).toEqual([['beside-doubled', 1]]);
    expect(markSplit(hammayim, [1, 2]).mark).toBe('close');
    // Split on both sides of its first half: through it is right, before it isn't.
    expect(kindsOf(hammayim, [1, through(1), 2])).toEqual([['beside-doubled', 1]]);
    // After it, before the וֹ that's its vowel: that split has a note of its own too.
    expect(kindsOf(word('הַיּוֹם'), [2])).toEqual([['beside-doubled', 1], ['extra', 2]]);
    expect(kindsOf(word('בָּאָרֶץ'), [through(0), 1, 2])).toEqual([['extra-single', 0]]);
    // One after a silent Sheva doesn't start the word, so it gets a note of its own.
    expect(kindsOf(word('מַבְדִּיל'), [2, through(2)])).toEqual([['extra-after-sheva', 2]]);
    expect(markSplit(hammayim, []).mark).toBe('miss');
  });

  it('can be asked about on its own, naming the letter when a word has more than one dagesh', () => {
    const bayyom = word('בַּיּוֹם');
    expect(isDoubled(doubledQuestion(bayyom, 'י'))).toBe(true);
    expect(isDoubled(doubledQuestion(bayyom, 'ב'))).toBe(false);
    expect(isHardened(bayyom.parts[0])).toBe(true);
    expect(isHardened(bayyom.parts[1])).toBe(false);
    expect(doubledQuestion(hammayim)).toEqual({ word: hammayim, at: 1 });
    expect(() => doubledQuestion(bayyom)).toThrow(/more than one letter with a dagesh/);
    expect(() => doubledQuestion(word('אָדָם'))).toThrow(/no letter with a dagesh/);
  });
});

describe('a letter with a Sheva', () => {
  const mavdil = word('מַבְדִּיל');
  const yishretsu = word('יִשְׁרְצוּ');

  it('shows its Sheva, silent or not, and starts a syllable when it is said and closes one when it is not', () => {
    expect(mavdil.word).toBe(nfc('מַבְדִּיל'));
    expect(reads(mavdil)).toBe('mav-dil');
    expect(kinds(mavdil)).toBe('c c');
    expect(reads(word('בְּרֵאשִׁית'))).toBe('be-re-shit');
    expect(reads(yishretsu)).toBe('yish-re-tsu');
    expect(reads(word('הַמְּאֹרֹת'))).toBe("ham-me-'o-rot");
    expect(reads(word('דֶּרֶךְ'))).toBe('de-rekh');
    expect(hasSheva(mavdil)).toBe(true);
    expect(hasSheva(word('הָאָרֶץ'))).toBe(false);
  });

  it('is found in its syllable, vocal or silent, on the second half of a doubled letter too', () => {
    const tags = (w: string) => syllablesIn(word(w)).map((s) => shevaIn(s)?.vocal);
    expect(tags('יִשְׁרְצוּ')).toEqual([false, true, undefined]);
    expect(tags('הַמְּאֹרֹת')).toEqual([undefined, true, undefined, undefined]);
    expect(tags('לָיְלָה')).toEqual([false, undefined]);
    // Often not said, but split here as if it is.
    expect(tags('שֹׁפְטֵי')).toEqual([undefined, true, undefined]);
  });

  it('says why its Sheva is vocal or silent, by where it sits', () => {
    expect(shevaReason(word('בְּרֵאשִׁית'), 0)).toBe('start');
    expect(shevaReason(word('הַמְּאֹרֹת'), 1)).toBe('doubled');
    expect(shevaReason(yishretsu, 1)).toBe('first');
    expect(shevaReason(yishretsu, 2)).toBe('second');
    expect(shevaReason(mavdil, 1)).toBe('short');
    expect(shevaReason(word('דֶּרֶךְ'), 2)).toBe('end');
    expect(shevaReason(word('שֹׁפְטֵי'), 1)).toBe('long');
    expect(shevaReason(word('וּרְבוּ'), 1)).toBe('long');
  });

  it('can be asked about on its own, but only where the rules settle it', () => {
    expect(isVocal(shevaQuestion(yishretsu, 'ר'))).toBe(true);
    expect(isVocal(shevaQuestion(yishretsu, 'שׁ'))).toBe(false);
    expect(shevaQuestion(mavdil)).toEqual({ word: mavdil, at: 1, reason: 'short' });
    expect(() => shevaQuestion(yishretsu)).toThrow(/more than one letter with a Sheva/);
    expect(() => shevaQuestion(word('אָדָם'))).toThrow(/no letter with a Sheva/);
    // After a short vowel it's silent, even where some readers say it.
    expect(isVocal(shevaQuestion(word('מַלְכֵי')))).toBe(false);
    // After a long vowel.
    expect(() => shevaQuestion(word('שֹׁפְטֵי'))).toThrow(/rules don't settle it/);
    expect(() => shevaQuestion(word('לָיְלָה'))).toThrow(/rules don't settle it/);
  });

  it('gets a split note on its Sheva', () => {
    expect(markSplit(mavdil, [1]).notes.map((n) => [n.kind, n.part.sheva?.said])).toEqual([['extra', 'silent'], ['missing', undefined]]);
    expect(markSplit(word('בְּרֵאשִׁית'), [3]).notes.map((n) => [n.kind, n.part.sheva?.said])).toEqual([['missing', undefined]]);
    expect(markSplit(yishretsu, [3]).notes.map((n) => [n.kind, n.part.sheva?.said])).toEqual([['missing', 'vocal']]);
  });
});

describe('marking syllables open or closed', () => {
  it('is right when every syllable is, close with one of several off, and says how each ends', () => {
    const mayim = word('מַיִם'); // מַ open, יִם closed
    expect(markOpenClosed(mayim, [false, true])).toEqual({ mark: 'right', wrong: [] });
    expect(markOpenClosed(mayim, [true, true])).toEqual({ mark: 'close', wrong: [0] });
    expect(markOpenClosed(mayim, [true, false])).toEqual({ mark: 'miss', wrong: [0, 1] });
    expect(markOpenClosed(word('יוֹם'), [false]).mark).toBe('miss');
    expect(syllablesIn(word('לֹא')).map(syllableEnd)).toEqual(['silent']);
    expect(syllablesIn(word('תֹהוּ')).map(syllableEnd)).toEqual(['vowel', 'vowel-letter']);
    expect(syllablesIn(mayim).map(syllableEnd)).toEqual(['vowel', 'closing']);
  });
});

describe('a split practice', () => {
  it('sends a missed word back a few words later', () => {
    const words = ['טוֹב', 'עֶרֶב', 'בָּרָא', 'אָדָם', 'הָאָרֶץ'].map(word);
    const missed = advanceSplit(startSplitPractice(words), false, 3);
    expect(missed.queue.map((w) => w.word)).toEqual([words[1], words[2], words[3], words[0], words[4]].map((w) => w.word));
    expect(missed.missed).toBe(1);
    const right = advanceSplit(missed, true, 3);
    expect(right.queue).toHaveLength(4);
    expect(right.correct).toBe(1);
  });
});

describe('a syllable splitting practice', () => {
  const practice = lessonsIn(buildCourse(course, courseLetters, vowels)).find((l) => l.id === 'syllable-splitting')!;
  const bank = practice.rounds!.split!;

  it('only asks words whose split the rules settle', () => {
    expect(isSettled(word('בְּרֵאשִׁית'))).toBe(true);
    expect(isSettled(word('מַבְדִּיל'))).toBe(true);
    // After וּ "and", a Sheva is vocal: וּ is a syllable of its own, and never has the stress.
    expect(isSettled(word('וּרְבוּ'))).toBe(true);
    // After a long vowel, it turns on stress.
    expect(isSettled(word('לָיְלָה'))).toBe(false);
    expect(isSettled(word('שֹׁפְטֵי'))).toBe(false);
    expect(isSettled(word('הָיְתָה'))).toBe(false);
  });

  it('asks words of more than one syllable, not the divine name or a Sheva that turns on stress', () => {
    const asked = new Set(bank.map((w) => w.word));
    expect(bank.length).toBeGreaterThan(200);
    expect(bank.every((w) => w.breaks.length > 0 && isSettled(w))).toBe(true);
    for (const w of ['בְּרֵאשִׁית', 'וַיְהִי', 'הַמַּיִם', 'הָאָרֶץ', 'וּבְכָל', 'רָקִיעַ', 'יַצְלִיחַ']) expect(asked, w).toContain(nfc(w));
    for (const w of ['טוֹב', 'לָיְלָה', 'שֹׁפְטֵי', 'יְהוָה', 'רוּחַ']) expect(asked, w).not.toContain(nfc(w));
  });

  it('keeps a furtive Patah in the syllable before it, which its letter closes', () => {
    const rakia = bank.find((w) => w.word === nfc('רָקִיעַ'))!;
    expect(reads(rakia)).toBe('ra-kia');
    expect(syllablesIn(rakia).map((s) => s.closed)).toEqual([false, true]);
    // רָ|קִי|עַ: one split too many, before the Ayin.
    expect(markSplit(rakia, [1, 3])).toMatchObject({ mark: 'close', notes: [{ kind: 'extra', at: 3, part: { furtive: true } }] });
  });

  it('shows each word as written, every dagesh and Sheva in it', () => {
    const mavdil = bank.find((w) => w.word === nfc('מַבְדִּיל'))!;
    expect(reads(mavdil)).toBe('mav-dil');
    expect(mavdil.parts[1].sheva?.said).toBe('silent');
  });

  it('deals each round 25 different words, with some of each topic', () => {
    expect(SPLIT_ROUND_SIZE).toBe(25);
    for (let seed = 1; seed <= 30; seed++) {
      const round = splitRound(bank, SPLIT_ROUND_SIZE, seeded(seed));
      expect(round).toHaveLength(25);
      expect(new Set(round.map((w) => w.word)).size).toBe(25);
      expect(new Set(round.map(splitTopic))).toEqual(new Set(['sheva', 'doubled', 'plain']));
    }
  });

  it('always deals some words with a furtive Patah and some with an ending Yod', () => {
    const practice = lessonsIn(buildCourse(course, courseLetters, vowels)).find((l) => l.id === 'syllable-splitting')!;
    const words = practice.words.map(splitWord);
    const count = (list: SplitWord[], kind: string) => list.filter((w) => slideOf(w) === kind).length;
    expect(count(words, 'yod')).toBe(8);
    expect(count(words, 'furtive')).toBe(10);
    for (let seed = 1; seed <= 30; seed++) {
      const round = splitRound(words, SPLIT_ROUND_SIZE, seeded(seed));
      expect(new Set(round.map((w) => w.word)).size).toBe(25);
      expect(count(round, 'furtive')).toBeGreaterThanOrEqual(SLIDES_A_ROUND);
      expect(count(round, 'yod')).toBeGreaterThanOrEqual(SLIDES_A_ROUND);
    }
  });

  it('deals what there is when a topic runs short', () => {
    const few = [word('הַמַּיִם'), word('הָאָרֶץ'), word('אָדָם'), word('עֶרֶב')];
    const round = splitRound(few, 3, seeded(1));
    expect(round.map(splitTopic).sort()).toEqual(['doubled', 'plain', 'plain']);
    expect(splitRound(few, 10, seeded(1))).toHaveLength(4);
  });
});
