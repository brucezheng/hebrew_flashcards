import { describe, expect, it } from 'vitest';
import { SYLLABLE_TIMES } from '../audio/syllableTimes';
import { courseLetters, vowels } from '../data/alphabet';
import { course, LOOK_ALIKES } from '../data/course';
import READING_WORDS from '../data/syllableReadingWords.json';
import { nfc } from './hebrew';
import { buildCourse, lessonsIn } from './lessons';
import { findMisses, findUndoubled, isUnsplit, isVowelless, markSyllables, readSplit, syllablesOff, typedSyllables, withFullDoubles } from './syllableReading';
import { isSettled, pickSlides, shevaReason, SLIDES_A_ROUND, slideOf, splitTranslit, splitWord, syllablesIn, through } from './syllables';
import { isRight, startWordPractice } from './words';

const lessons = lessonsIn(buildCourse(course, courseLetters, vowels));
const lesson = lessons.find((l) => l.id === 'sight-reading-syllables')!;
const splitting = lessons.find((l) => l.id === 'syllable-splitting')!;
const item = (word: string) => {
  const found = lesson.words.find((w) => w.word === nfc(word));
  if (!found) throw new Error(`${word} isn't in the practice`);
  return found;
};
const known = lesson.known.map((k) => ({ letter: k.id, name: k.name, translit: k.translit, also: k.also }));
const split = (word: string, answer: string) => readSplit(item(word), splitWord(item(word)), answer);

describe('Sight Reading Syllables', () => {
  it('asks the words it has recordings for, the same ones as Syllable Splitting, 25 a round', () => {
    const words = lesson.words.map((w) => w.word).sort();
    expect(words).toEqual(Object.keys(READING_WORDS).map(nfc).sort());
    expect(words).toEqual(splitting.words.map((w) => w.word).sort());
    expect(lesson.rounds).toMatchObject({ bySyllable: true, size: 25, order: 'shuffled', frequencyRoot: 3 });
    expect(new Set(startWordPractice(lesson.words, Math.random, lesson.rounds!.size).words).size).toBe(25);
  });

  it('has some words with a furtive Patah and some with an ending Yod in every round', () => {
    for (let i = 0; i < 30; i++) {
      const { words } = startWordPractice(lesson.words, Math.random, lesson.rounds!.size, { required: pickSlides(lesson.words, splitWord), filler: [] }, { order: 'shuffled', root: 3 });
      expect(new Set(words).size).toBe(25);
      const kinds = words.map((w) => slideOf(splitWord(w)));
      for (const kind of ['furtive', 'yod']) expect(kinds.filter((k) => k === kind).length, kind).toBeGreaterThanOrEqual(SLIDES_A_ROUND);
    }
  });

  it('asks only words the rules split, each with a meaning', () => {
    for (const w of lesson.words) {
      expect(isSettled(splitWord(w)), w.word).toBe(true);
      expect(w.gloss, w.word).toBeTruthy();
    }
  });

  it('takes the answer it shows for each word, which is the one the word list gives', () => {
    for (const [word, answer] of Object.entries(READING_WORDS)) {
      expect(splitTranslit(splitWord(item(word))), word).toBe(answer);
      expect(split(word, answer), word).toMatchObject({ right: true, notes: [] });
      expect(markSyllables(item(word), splitWord(item(word)), answer), word).toEqual(answer.split('-').map(() => null));
    }
  });

  it('has a time for each syllable of each word, so they light up as they are said', () => {
    for (const w of lesson.words) expect(SYLLABLE_TIMES.get(w.word), w.word).toHaveLength(syllablesIn(splitWord(w)).length);
  });
});

describe('typedSyllables', () => {
  it('takes a hyphen, whatever dash was typed for one, or a space', () => {
    for (const answer of ['be-re-shit', 'Be–re—shit', 'be re shit', ' be - re - shit ', '-be-re--shit-', 'be־re·shit']) expect(typedSyllables(answer), answer).toEqual(['be', 're', 'shit']);
  });
});

describe('readSplit', () => {
  it('is right for letters that can be typed or left out', () => {
    for (const answer of ['e-lo-him', 'e-lo-hiym', "'e-lo-him"]) expect(split('אֱלֹהִים', answer)?.right, answer).toBe(true);
    expect(split('בְּרֵאשִׁית', "be-re'-shit")?.right).toBe(true);
    expect(split('הָאָרֶץ', 'ha-a-rets')?.right).toBe(true);
  });

  it('is null when a sound is off', () => {
    expect(split('מַבְדִּיל', 'mav-del')).toBeNull();
    expect(split('מַבְדִּיל', 'ma-ve-dil')).toBeNull();
  });

  it('says which letter a split is off by', () => {
    expect(split('מַבְדִּיל', 'ma-vdil')).toMatchObject({ right: false, whole: true, picked: [1], notes: [{ kind: 'extra', at: 1 }, { kind: 'missing', at: 2 }] });
    expect(split('אֱלֹהִים', 'e-lohim')).toMatchObject({ right: false, notes: [{ kind: 'missing', at: 2 }] });
  });

  it('splits a doubled letter only when it is typed twice', () => {
    expect(split('הַמַּיִם', 'ham-ma-yim')).toMatchObject({ right: true, picked: [through(1), 2] });
    expect(split('הַמַּיִם', 'ha-ma-yim')).toMatchObject({ right: false, notes: [{ kind: 'beside-doubled', at: 1 }] });
    expect(split('הַמַּיִם', 'ha-mma-yim')).toMatchObject({ right: false, notes: [{ kind: 'beside-doubled', at: 1 }] });
    expect(split('הַמַּיִם', 'ham-a-yim')).toMatchObject({ right: false, whole: false, notes: [{ kind: 'missing-doubled', at: 1 }] });
  });

  it('is never right with a hyphen between a letter and its vowel', () => {
    expect(split('מַבְדִּיל', 'mavd-il')).toMatchObject({ right: false, whole: false, notes: [{ kind: 'missing', at: 2 }] });
    expect(split('מַבְדִּיל', 'mav-d-il')).toMatchObject({ right: false, whole: false, notes: [] });
  });
});

describe('withFullDoubles', () => {
  const read = (word: string, answer: string) => withFullDoubles(splitWord(item(word)), answer);
  it('takes a doubled שׁ or צ with only its first letter typed twice', () => {
    expect(read('הַשָּׁמַיִם', 'has-sha-ma-yim')).toBe('hash-sha-ma-yim');
    expect(read('הַשָּׁמַיִם', 'ha-ssha-ma-yim')).toBe('ha-shsha-ma-yim');
    expect(read('הַשָּׁמַיִם', 'hasshamayim')).toBe('hashshamayim');
    expect(read('יִתְיַצְּבוּ', 'yit-yat-tse-vu')).toBe('yit-yats-tse-vu');
    expect(read('הַשִּׁשִּׁי', 'ha-shis-shi')).toBe('ha-shish-shi');
  });
  it('leaves any other answer as typed', () => {
    for (const answer of ['hash-sha-ma-yim', 'ha-sha-ma-yim', 'has-sa-ma-yim']) expect(read('הַשָּׁמַיִם', answer)).toBe(answer);
    expect(read('יִשְׁרְצוּ', 'yis-re-tsu')).toBe('yis-re-tsu');
  });
});

describe('isUnsplit', () => {
  it('is a word read right in one piece', () => {
    const word = splitWord(item('אֱלֹהִים'));
    expect(isUnsplit(item('אֱלֹהִים'), word, 'elohim')).toBe(true);
    expect(isUnsplit(item('אֱלֹהִים'), word, 'elohem')).toBe(false);
    expect(isUnsplit(item('אֱלֹהִים'), word, 'elo-him')).toBe(false);
  });
});

describe('isVowelless', () => {
  const vowelless = (word: string, answer: string) => isVowelless(item(word), splitWord(item(word)), answer);
  it('is a word typed without its vowels, as in the practices before', () => {
    expect(vowelless('בְּרֵאשִׁית', 'br-shyt')).toBe(true);
    expect(vowelless('דֶּרֶךְ', 'drkh')).toBe(true);
    expect(vowelless('בְּרֵאשִׁית', 'bre-shit')).toBe(false);
  });
  it('is not a vocal Sheva read as silent where every other vowel is a letter', () => {
    for (const [word, answer] of [['וּרְדוּ', 'ur-du'], ['פְּרוּ', 'pru'], ['וְעוֹף', "v'of"]]) {
      expect(vowelless(word, answer), answer).toBe(false);
      expect(findMisses(item(word), splitWord(item(word)), answer, known, LOOK_ALIKES).misses, answer).toMatchObject([{ kind: 'sheva', vocal: true }]);
    }
  });
});

describe('findMisses', () => {
  const found = (word: string, answer: string) => findMisses(item(word), splitWord(item(word)), answer, known, LOOK_ALIKES);
  const kinds = (word: string, answer: string) => found(word, answer).misses.map((m) => [m.kind, m.at]);

  it('finds a silent Sheva said, and a vocal one left out, with how the word would split', () => {
    expect(found('מַבְדִּיל', 'ma-ve-dil')).toEqual({ near: true, misses: [{ kind: 'sheva', at: 1, vocal: false, right: { forms: ['מַבְ'].map(nfc), translit: 'mav' }, typed: { forms: ['מַ', 'בְ'].map(nfc), translit: 'ma-ve' } }] });
    expect(found('בְּרֵאשִׁית', 'bre-shit').misses).toMatchObject([{ kind: 'sheva', at: 0, vocal: true, right: { translit: 'be-re' }, typed: { translit: 'bre' } }]);
    expect(found('הַמְּאֹרֹת', 'ham-o-rot').misses).toMatchObject([{ kind: 'sheva', at: 1, vocal: true, right: { translit: 'ham-me' }, typed: { translit: 'ham' } }]);
    expect(found('וַיְהִי', 'va-ye-hi').misses).toMatchObject([{ kind: 'sheva', at: 1, vocal: false, right: { translit: 'vay' }, typed: { translit: 'va-ye' } }]);
  });

  it('finds every Sheva read as the other kind, in every word that has one', () => {
    let shevas = 0;
    for (const w of lesson.words) {
      const word = splitWord(w);
      word.parts.forEach((part, at) => {
        if (!part.sheva) return;
        shevas++;
        const bare = w.pointed!.parts[at].letter.translit;
        const answer = w.letters.map((l, i) => (i !== at ? l.translit : part.sheva!.said === 'silent' ? `${bare}e` : bare)).join('');
        // Often said, and right that way too (מַלְכֵי `mal-khe` or `ma-le-khe`): nothing was misread.
        if (isRight(w, answer)) return expect(part.sheva.said).toBe('silent');
        const { misses, near } = findMisses(w, word, answer, known, LOOK_ALIKES);
        expect(misses.map((m) => [m.kind, m.at]), `${w.word} ${answer}`).toEqual([['sheva', at]]);
        expect(near).toBe(true);
        // One the rules don't settle by the vowel before it is only ever after וּ "and".
        if (shevaReason(word, at) === 'long') expect([at, word.parts[0].form], w.word).toEqual([1, nfc('וּ')]);
      });
    }
    expect(shevas).toBeGreaterThan(100);
  });

  it('finds two Shevas at once, and one alongside another miss', () => {
    expect(found('לְמֶמְשֶׁלֶת', 'lme-me-she-let')).toMatchObject({ near: true, misses: [{ kind: 'sheva', at: 0 }, { kind: 'sheva', at: 2 }] });
    expect(found('מַבְדִּיל', 'ma-ve-del')).toMatchObject({ near: false, misses: [{ kind: 'sheva', at: 1 }, { kind: 'vowel', at: 2, typed: 'e' }] });
  });

  it('finds a letter typed twice that is not doubled', () => {
    expect(found('מַבְדִּיל', 'mav-ddil').misses).toMatchObject([{ kind: 'doubled', at: 2, doubles: false, right: { translit: 'mav-dil' }, typed: { translit: 'mav-ddil' } }]);
    expect(found('בָּרָא', 'bar-ra').misses).toMatchObject([{ kind: 'doubled', at: 1, doubles: false, typed: { translit: 'bar-ra' } }]);
  });

  it('shows a letter with no dagesh typed twice in Hebrew, twice and with a dagesh, as Syllable Splitting draws a split letter', () => {
    expect(found('בָּרָא', 'bar-ra').misses[0]).toMatchObject({ typed: { forms: ['בָּרּ', 'רָּא'].map(nfc), translit: 'bar-ra' } });
    expect(found('אֱלֹהִים', 'el-lo-him').misses[0]).toMatchObject({ typed: { forms: ['אֱלּ', 'לֹּ'].map(nfc), translit: 'el-lo' } });
  });

  it('finds a letter read as its look-alike, or as another', () => {
    expect(found('בַּיּוֹם', 'vay-yom')).toMatchObject({ near: true, misses: [{ kind: 'look-alike', at: 0, mixUp: { readAs: { name: 'Vet' } } }] });
    const [miss] = found('לְמִינֵהוּ', 'ke-mi-ne-hu').misses;
    expect(miss).toMatchObject({ kind: 'letter', at: 0, typed: 'k' });
    expect(miss.kind === 'letter' && miss.readAs.map((l) => l.name)).toEqual(['Kof', 'Kaf']);
  });

  it('finds a vowel read as another, or left out', () => {
    expect(found('הַמְּאֹרֹת', "ham-ma-'o-rot")).toMatchObject({ near: true, misses: [{ kind: 'vowel', at: 1, typed: 'a' }] });
    expect(found('אָדָם', 'e-dam')).toMatchObject({ near: true, misses: [{ kind: 'vowel', at: 0, typed: 'e' }] });
    // A vowel letter is the vowel itself.
    expect(found('הָאוֹר', "ha-'r")).toMatchObject({ near: true, misses: [{ kind: 'vowel', at: 2, typed: '' }] });
    expect(kinds('בָּרָא', 'be-ra')).toEqual([['vowel', 0]]);
    expect(found('אָדָם', 'a-dm').misses).toMatchObject([{ kind: 'vowel', at: 1, typed: '' }]);
  });

  it('looks for what is off only in the syllables that are, when there are as many as the word has', () => {
    expect(kinds('אַשְׁרֵי', 'ash-er')).toEqual([['other', 2]]);
    expect(kinds('הַמַּיִם', 'ham-ma-dem')).toEqual([['other', 2]]);
    expect(kinds('צַדִּיקִים', 'sad-di-kem')).toEqual([['letter', 0], ['vowel', 3]]);
    // Doubled and typed once, alongside something else.
    expect(kinds('הַמַּיִם', 'ha-ma-yem')).toEqual([['doubled', 1], ['vowel', 2]]);
    expect(kinds('הַמַּיִם', 'ham-ma-yem')).toEqual([['vowel', 2]]);
  });

  it('leaves a consonant with its own letter, not the Vav after it', () => {
    // Typed twice, so not kept in one syllable: only the vowel is off.
    expect(kinds('בַּיּוֹם', 'bay-yam')).toEqual([['vowel', 2]]);
    expect(kinds('בַּיּוֹם', 'bay-yem')).toEqual([['vowel', 2]]);
    expect(kinds('הָאוֹר', 'ha-hor')).toEqual([['letter', 1]]);
  });

  it('finds half of a doubled letter read as another, as one thing', () => {
    for (const answer of ['ham-la-yim', 'hal-ma-yim']) {
      expect(found('הַמַּיִם', answer).misses, answer).toMatchObject([{ kind: 'letter', at: 1, typed: 'l' }]);
    }
  });

  it('finds a Vav vowel that is off alongside another letter', () => {
    expect(kinds('לְמִינֵהוּ', 'le-ma-ne-ho')).toEqual([['vowel', 1], ['look-alike', 5]]);
    expect(kinds('הָאוֹר', "he-'ur")).toEqual([['vowel', 0], ['look-alike', 2]]);
    expect(kinds('בַּיּוֹם', 'bey-yum')).toEqual([['vowel', 0], ['look-alike', 2]]);
  });

  it('finds one vowel or consonant that is off at its own letter, in every word', () => {
    let tried = 0;
    const off: string[] = [];
    for (const w of lesson.words) {
      const word = splitWord(w);
      const syllables = syllablesIn(word).map((s) => s.parts);
      syllables.forEach((parts, k) =>
        parts.forEach((part, j) => {
          // Either half of a doubled letter, too.
          const at = word.parts.findIndex((p) => p === part || p.dagesh?.halves.includes(part));
          if (part.translit === '') return;
          const [, consonant, vowel] = /^(.*?)([aeiou]?)$/.exec(part.translit)!;
          const others = [
            ...(vowel ? ['a', 'e', 'i', 'o', 'u'].filter((v) => v !== vowel).map((v) => consonant + v) : []),
            // Not as the letter before it: `yil-lag` for יִלְעַג reads as that one typed twice.
            ...(consonant && !part.dagesh ? ['l', 'g', 'z', 'n'].filter((c) => c !== consonant && c !== word.parts[at - 1]?.translit).map((c) => c + vowel) : []),
          ];
          for (const other of others) {
            const answer = syllables.map((ps, k2) => ps.map((p, j2) => (k2 === k && j2 === j ? other : p.translit)).join('')).join('-');
            tried++;
            const at2 = findMisses(w, word, answer, known, LOOK_ALIKES).misses.map((m) => m.at);
            if (at2.join() !== String(at)) off.push(`${w.word} ${answer}: ${at} but ${at2.join()}`);
          }
        }),
      );
    }
    expect(off).toEqual([]);
    expect(tried).toBeGreaterThan(3000);
  });

  it('finds nothing off when every sound is right', () => {
    expect(found('מַבְדִּיל', 'ma-vdil')).toEqual({ misses: [], near: true });
  });
});

describe('findUndoubled', () => {
  const undoubled = (word: string, answer: string) => findUndoubled(splitWord(item(word)), split(word, answer)!, answer);
  it('finds a doubled letter kept in one syllable, with the two syllables it is in', () => {
    expect(undoubled('הַגְּדֹלִים', 'ha-ge-do-lim')).toEqual([{ kind: 'doubled', at: 1, doubles: true, right: { forms: ['הַג', 'גְ'].map(nfc), translit: 'hag-ge' }, typed: { forms: ['הַ', 'גְּ'].map(nfc), translit: 'ha-ge' } }]);
    expect(undoubled('הַמַּיִם', 'ha-mma-yim')).toMatchObject([{ typed: { translit: 'ha-mma' } }]);
    // A hyphen between a letter and its vowel can't be shown in Hebrew.
    expect(undoubled('הַמַּיִם', 'ham-a-yim')).toEqual([{ kind: 'doubled', at: 1, doubles: true, right: { forms: ['הַמ', 'מַ'].map(nfc), translit: 'ham-ma' }, typed: { translit: 'ham-a' } }]);
  });
  it('finds none in a split that is off for another reason', () => {
    expect(undoubled('מַבְדִּיל', 'ma-vdil')).toEqual([]);
  });
});

describe('syllablesOff', () => {
  it('is the syllables with a letter that is off', () => {
    const word = splitWord(item('הַמְּאֹרֹת'));
    expect(syllablesOff(word, findMisses(item('הַמְּאֹרֹת'), word, 'ham-o-rot', known, LOOK_ALIKES).misses)).toEqual([false, true, false, false]);
  });
});

describe('markSyllables', () => {
  const marks = (word: string, answer: string) => markSyllables(item(word), splitWord(item(word)), answer);
  it('puts what was typed on each syllable that is off', () => {
    expect(marks('הַמְּאֹרֹת', "ham-ma-'o-rot")).toEqual([null, 'ma', null, null]);
  });
  it('is null when the syllables do not line up', () => {
    expect(marks('מַבְדִּיל', 'ma-ve-dil')).toBeNull();
  });

  it('reads a furtive Patah in the syllable before it, and marks one split off on its own', () => {
    expect(split('רָקִיעַ', 'ra-kia')).toMatchObject({ right: true });
    expect(split('יַצְלִיחַ', 'yats-liaẖ')).toMatchObject({ right: true });
    expect(split('רָקִיעַ', 'ra-ki-a')).toMatchObject({ right: false, whole: true, notes: [{ kind: 'extra', at: 3, part: { furtive: true } }] });
    expect(split('יַצְלִיחַ', 'yats-li-aẖ')).toMatchObject({ right: false, whole: true, notes: [{ kind: 'extra', part: { furtive: true } }] });
  });
});
