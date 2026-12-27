import { describe, expect, it } from 'vitest';
import manifest from '../../public/audio/manifest.json';
import { SYLLABLE_TIMES } from '../audio/syllableTimes';
import { courseLetters, vowels } from '../data/alphabet';
import { course, LOOK_ALIKES } from '../data/course';
import { EXCEPTION_WORDS, KAMATS_KATAN_AFTER_SYLLABLES } from '../data/exceptionWords';
import { VOWEL_WORDS } from '../data/vowelWords';
import { DAGESH, nfc, SHEWA } from './hebrew';
import { buildCourse, lessonsIn } from './lessons';
import { findFurtiveSwap, isDivineNameSpelledOut } from './pointedWords';
import { findMisses, isSplitUp, readSplit, readWhole } from './syllableReading';
import { splitTranslit, splitWord, syllablesIn } from './syllables';
import { startWordPractice } from './words';

const lessons = lessonsIn(buildCourse(course, courseLetters, vowels));
const lesson = lessons.find((l) => l.id === 'full-sight-reading')!;
const item = (word: string) => {
  const found = lesson.words.find((w) => nfc(w.word) === nfc(word));
  if (!found) throw new Error(`${word} isn't in the practice`);
  return found;
};
const wordOf = (word: string) => (item(word).pointed?.divine ? null : splitWord(item(word)));
const read = (word: string, answer: string) => readWhole(item(word), wordOf(word), answer);
const known = lesson.known.map((k) => ({ letter: k.id, name: k.name, translit: k.translit, also: k.also }));

describe('Full Sight Reading', () => {
  it('is in a section of its own, right after Sight Reading Syllables', () => {
    const at = lessons.indexOf(lesson);
    expect(lessons[at - 1].id).toBe('sight-reading-syllables');
    expect(lesson.sectionTitle).toBe('Wrapping Up the Hebrew Writing System');
  });

  it('asks every word of Genesis 1 and Psalms 1 and 2, 25 a round, common ones more often', () => {
    const bank = [...VOWEL_WORDS, ...EXCEPTION_WORDS, ...KAMATS_KATAN_AFTER_SYLLABLES];
    expect(lesson.words).toHaveLength(bank.length);
    expect(lesson.rounds).toMatchObject({ full: true, size: 25, order: 'shuffled', frequencyRoot: 3 });
    expect(new Set(startWordPractice(lesson.words, Math.random, lesson.rounds!.size).words).size).toBe(25);
    for (const w of lesson.words) expect(w.gloss, w.word).toBeTruthy();
  });

  it('shows each word as written: a doubling dagesh and a silent Sheva too', () => {
    expect(item('הַמַּיִם').word).toContain(DAGESH);
    expect(item('וַיְהִי').word).toContain(SHEWA);
    expect(item('מַבְדִּיל').word).toBe(nfc('מַבְדִּיל'));
  });

  it('takes the answer it shows for each word', () => {
    for (const w of lesson.words) {
      const word = wordOf(w.word);
      const shown = word ? word.translit : w.translit;
      expect(read(w.word, shown), w.word).toMatchObject({ right: true, misses: [] });
    }
  });

  it("takes the answer it shows for each of Reading Practice's words too, whose missed words are asked the same way", () => {
    const words = lessons.filter((l) => l.rounds?.phrases).flatMap((l) => l.words);
    expect(words.length).toBeGreaterThan(0);
    for (const w of words) {
      const word = w.pointed?.divine ? null : splitWord(w);
      expect(readWhole(w, word, word ? word.translit : w.translit), w.word).toMatchObject({ right: true, misses: [] });
      expect(w.gloss, w.word).toBeTruthy();
      if (word) expect(SYLLABLE_TIMES.get(nfc(w.word)), w.word).toHaveLength(syllablesIn(word).length);
    }
  });

  it('takes hyphens too, but only all of them, in the right places', () => {
    const split = (word: string, answer: string) => {
      expect(isSplitUp(wordOf(word), answer), answer).toBe(true);
      return readSplit(item(word), splitWord(item(word)), answer);
    };
    for (const w of lesson.words) {
      const word = wordOf(w.word);
      if (word && word.breaks.length > 0) expect(split(w.word, splitTranslit(word)), w.word).toMatchObject({ right: true });
    }
    expect(split('הַמָּאוֹר', "ham-ma-'or")).toMatchObject({ right: true });
    expect(split('הַמָּאוֹר', 'ham-maor')).toMatchObject({ right: false, whole: true, notes: [{ kind: 'missing', at: 2 }] });
    // A word of one syllable has none to type.
    expect(split('רוּחַ', 'ru-aẖ')).toMatchObject({ right: false, notes: [{ kind: 'extra', part: { furtive: true } }] });
    expect(isSplitUp(wordOf('הַמָּאוֹר'), 'hammaor')).toBe(false);
    expect(isSplitUp(wordOf('יְהוָה'), 'a-do-nay')).toBe(false);
  });

  it('reads the exceptions: a furtive Patah, a kamats katan (shown as the Kamats it is written as), the divine name', () => {
    expect(read('רוּחַ', 'ruaẖ')?.right).toBe(true);
    expect(read('כָּל', 'kol')?.right).toBe(true);
    expect(read('לְאָכְלָה', 'le\'okhla')?.right).toBe(true);
    expect(read('קָדְשִׁי', 'kodshi')?.right).toBe(true);
    expect(read('יְהוָה', 'adonay')?.right).toBe(true);
    expect(findFurtiveSwap(item('רוּחַ'), 'ruẖa')).not.toBeNull();
    expect(isDivineNameSpelledOut(item('יְהוָה'), 'yhvh')).toBe(true);
  });

  it('takes a doubled letter typed once as a near miss, with that letter to look at again', () => {
    const once = read('הַמַּיִם', 'hamayim');
    expect(once).toMatchObject({ right: false, misses: [{ kind: 'doubled', doubles: true, at: 1 }] });
    expect(read('הַמַּיִם', 'hammayim')?.right).toBe(true);
  });

  it('takes a two-letter spelling doubled or not, as it is written once', () => {
    expect(read('הַשָּׁמַיִם', 'hashamayim')?.right).toBe(true);
    expect(read('הַשָּׁמַיִם', 'hashshamayim')?.right).toBe(true);
  });

  it('explains a Sheva read as the other kind, now that the word shows it', () => {
    const silentSaid = findMisses(item('וַיְהִי'), splitWord(item('וַיְהִי')), 'vayehi', known, LOOK_ALIKES);
    expect(silentSaid).toMatchObject({ near: true, misses: [{ kind: 'sheva', vocal: false }] });
    const vocalLeftOut = findMisses(item('בְּרֵאשִׁית'), splitWord(item('בְּרֵאשִׁית')), 'breshit', known, LOOK_ALIKES);
    expect(vocalLeftOut).toMatchObject({ near: true, misses: [{ kind: 'sheva', vocal: true }] });
    expect(read('וַיְהִי', 'vayehi')).toBeNull();
  });

  it('takes a Sheva after a long vowel as vocal, with or without hyphens', () => {
    const word = splitWord(item('שֹׁפְטֵי'));
    expect(read('שֹׁפְטֵי', 'shofete')).toMatchObject({ right: true });
    expect(readSplit(item('שֹׁפְטֵי'), word, 'sho-fe-te')).toMatchObject({ right: true });
    expect(read('שֹׁפְטֵי', 'shofte')).toBeNull();
    expect(readSplit(item('שֹׁפְטֵי'), word, 'shof-te')).toBeNull();
    for (const answer of ['shofte', 'shof-te']) {
      expect(findMisses(item('שֹׁפְטֵי'), word, answer, known, LOOK_ALIKES), answer).toMatchObject({ near: true, misses: [{ kind: 'sheva', vocal: true }] });
    }
  });

  it('has a recording of every word, and a time for each syllable (but God\'s name, which shows none), so it plays and lights up after each answer', () => {
    const recorded = new Set(Object.keys(manifest).map(nfc));
    for (const w of lesson.words) {
      expect(recorded.has(nfc(w.word)), w.word).toBe(true);
      const word = wordOf(w.word);
      if (word) expect(SYLLABLE_TIMES.get(nfc(w.word)), w.word).toHaveLength(syllablesIn(word).length);
    }
  });
});
