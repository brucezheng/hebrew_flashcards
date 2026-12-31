import { describe, expect, it } from 'vitest';
import { nfc } from '../engine/hebrew';
import { asInText, checkPhrase, phraseBankWords, verseText, type Phrase } from '../engine/phraseReading';
import { isDivineNameSpelledOut } from '../engine/pointedWords';
import { splitWord, syllablesIn } from '../engine/syllables';
import { isRight, type WordItem } from '../engine/words';
import { CREATION_WORDS } from './creationWords';
import { EXCEPTION_WORDS, KAMATS_KATAN_AFTER_SYLLABLES } from './exceptionWords';
import { GENESIS_VERSES, GENESIS_WORDS } from './genesisPhrases';
import { PSALM_WORDS } from './psalmPhrases';
import { readerPassages } from './readerPassages';
import { VOWEL_WORDS } from './vowelWords';

const passages = readerPassages();
const words = new Map(passages.flatMap((v) => v.verse.words.map(({ item }) => [item.word, item] as const)));
const word = (w: string): WordItem => {
  const item = words.get(nfc(w));
  if (!item) throw new Error(`${w} isn't in the passages`);
  return item;
};
const text = (phrase: Phrase) => phrase.english.map((e) => e.text).join(' ');

describe('the verses only the Bible reader reads', () => {
  it('are Genesis 2:4–5:32, in order', () => {
    const chapter = (c: number, from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => `Genesis ${c}:${from + i}`);
    expect(passages.map((v) => v.ref)).toEqual([...chapter(2, 4, 25), ...chapter(3, 1, 24), ...chapter(4, 1, 26), ...chapter(5, 1, 32)]);
    // Built, a verse is written as its text is, which is how its recording is found.
    passages.forEach((v, i) => expect(verseText(v.verse), v.ref).toBe(verseText(GENESIS_VERSES[i])));
  });

  it('add only words no other bank has, each once and each in a verse', () => {
    const own = GENESIS_WORDS.map((w) => asInText(w.word));
    const others = new Set([...VOWEL_WORDS, ...EXCEPTION_WORDS, ...KAMATS_KATAN_AFTER_SYLLABLES, ...CREATION_WORDS, ...PSALM_WORDS].map((w) => asInText(w.word)));
    const used = new Set(phraseBankWords(GENESIS_VERSES).map(asInText));
    expect(new Set(own).size).toBe(own.length);
    expect(own.filter((w) => others.has(w))).toEqual([]);
    expect(own.filter((w) => !used.has(w))).toEqual([]);
  });

  it('tie every piece of English to a word of its phrase, and leave no phrase without any', () => {
    for (const p of GENESIS_VERSES.flatMap((v) => v.halves.flat())) {
      const count = p.he.split(/[\s\u05BE]+/).length;
      expect(p.en.some(([, w]) => w !== undefined), p.he).toBe(true);
      for (const [piece, w] of p.en) if (w !== undefined) expect(w >= 1 && w <= count, `${p.he}: ${piece}`).toBe(true);
    }
  });

  it('write English with no quotes of the wrong kind and no double spaces', () => {
    for (const v of passages) {
      expect(text(v.verse), v.ref).not.toMatch(/["']| {2}/);
      expect(text(v.verse), v.ref).toMatch(/[.,:;?—”’]$/);
    }
  });

  it('take each word read as it’s shown', () => {
    for (const v of passages) expect(checkPhrase(v.verse, v.verse.words.map((w) => w.item.translit)), v.ref).toEqual(v.verse.words.map(() => true));
  });
});

describe('spellings the reading practices don’t have', () => {
  it.each([
    ['לַיהוָה', 'ladonay', ['ladonai']],
    ['יְהֹוָה', 'adonay', ['adonai']],
    // The Yod and the Vav are silent, and typing them isn't a miss.
    ['פָּנָיו', 'panav', ['panayv']],
    ['הִוא', 'hi', ['hiv']],
    // A Vav with a vowel of its own, not the vowel Holam vav.
    ['עֲוֺנִי', 'avoni', []],
    // Said together with the word before it (מַה־זֹּאת), which doubles nothing here.
    ['זֹּאת', 'zot', []],
  ])('reads %s as %s', (w, translit, also) => {
    expect(word(w).translit).toBe(translit);
    for (const answer of [translit, ...also]) expect(isRight(word(w), answer), answer).toBe(true);
  });

  it('writes a dagesh at the end of a word once, since no syllable starts there', () => {
    const split = splitWord(word('וְנָהָרּ'));
    expect(split.translit).toBe('venahar');
    expect(syllablesIn(split).map((s) => s.translit)).toEqual(['ve', 'na', 'har']);
    for (const answer of ['venahar', 'venaharr']) expect(isRight(word('וְנָהָרּ'), answer), answer).toBe(true);
  });

  it('sends back the divine name read by its letters, without counting it', () => {
    for (const typed of ['layhvah', 'lyhwh', 'yehvah', 'lahashem', "l'hashem", 'to the LORD']) expect(isDivineNameSpelledOut(word('לַיהוָה'), typed), typed).toBe(true);
    expect(isDivineNameSpelledOut(word('לַיהוָה'), 'ladonay')).toBe(false);
  });
});
