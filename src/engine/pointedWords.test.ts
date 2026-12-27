import { describe, expect, it } from 'vitest';
import { courseLetters, vowels } from '../data/alphabet';
import { LOOK_ALIKES, course } from '../data/course';
import { POINTED_GLOSSES } from '../data/glosses';
import { EXCEPTION_WORDS } from '../data/exceptionWords';
import { VOWEL_WORDS } from '../data/vowelWords';
import { nfc } from './hebrew';
import { buildCourse, lessonsIn } from './lessons';
import { findFurtiveSwap, findPointedMixUp, findVowelSlip, isDivineNameSpelledOut, isLettersOnly } from './pointedWords';
import { isRight, lookAlikeKey, mixUpPairs, mixUpReading, plannedRounds, readLetters, shownReadings, type WordItem, type WordLetter } from './words';

const lesson = lessonsIn(buildCourse(course, courseLetters, vowels)).find((l) => l.id === 'sight-reading-vowels')!;
/** A bank word, by how it's written in the text (each item shows it without the marks it hides). */
const word = (w: string): WordItem => {
  const i = VOWEL_WORDS.findIndex((x) => nfc(x.word) === nfc(w));
  if (i < 0) throw new Error(`${w} isn't in the bank`);
  return lesson.words[i];
};
const SHEVA = '\u05B0';
const HATAF = /[\u05B1-\u05B3]/;

describe('the Sight Reading Vowels word bank', () => {
  it('builds every word, with its vowels', () => {
    expect(lesson.words).toHaveLength(VOWEL_WORDS.length);
    lesson.words.forEach((w, i) => expect(w.count).toBe(VOWEL_WORDS[i].count));
    for (const w of lesson.words) expect(w.pointed?.parts.length).toBe(w.letters.length);
  });

  it('marks every Sheva as vocal or silent', () => {
    for (const { word: w, shevas } of VOWEL_WORDS) {
      expect(shevas, w).toMatch(/^[vse]*$/);
      expect(shevas.length, w).toBe([...w].filter((c) => c === SHEVA).length);
    }
  });

  it('shows a vocal Sheva and hides a silent one', () => {
    lesson.words.forEach((w, i) => {
      const { shevas } = VOWEL_WORDS[i];
      expect([...w.word].filter((c) => c === SHEVA).length, w.word).toBe(shevas.replace(/[se]/g, '').length);
    });
  });

  it('shows no two words the same', () => {
    const shown = lesson.words.map((w) => w.word);
    expect(shown.filter((w, i) => shown.indexOf(w) !== i)).toEqual([]);
  });

  it('leaves out furtive Patah, kamats katan and the divine name', () => {
    const words = new Set(VOWEL_WORDS.map((w) => w.word));
    for (const w of ['רוּחַ', 'כָּל', 'וּלְכָל', 'יְהוָה']) expect(words.has(nfc(w)), w).toBe(false);
  });

  it('plans its first rounds to ask every letter and every vowel mark', () => {
    const rounds = plannedRounds(lesson.words, undefined, lesson.rounds?.size, { order: lesson.rounds?.order });
    const asked = rounds.flatMap((r) => [...r.required, ...r.filler]).flatMap((w) => w.pointed!.parts);
    const all = lesson.words.flatMap((w) => w.pointed!.parts);
    const marks = (parts: typeof all) => new Set(parts.flatMap((p) => (p.vowel ? [p.vowel.sign] : [])));
    const letters = (parts: typeof all) => new Set(parts.map((p) => p.letter.letter));
    expect(marks(asked)).toEqual(marks(all));
    expect(letters(asked)).toEqual(letters(all));
  });

  it('gives a word whose vowels settle its meaning that meaning alone', () => {
    expect(word('וִיהִי').gloss).toBe('and let there be');
    expect(word('וַיְהִי').gloss).toBe('and there was');
    expect(word('מַלְכִּי').gloss).toBe('my king');
    expect(word('מַלְכֵי').gloss).toBe('kings of');
  });

  it('has a pointed meaning only for words in a pointed bank', () => {
    const bank = new Set([...VOWEL_WORDS, ...EXCEPTION_WORDS].map((w) => nfc(w.word)));
    expect(Object.keys(POINTED_GLOSSES).filter((w) => !bank.has(nfc(w)))).toEqual([]);
  });

  it('has a meaning for every word', () => {
    expect(lesson.words.filter((w) => !w.gloss?.trim()).map((w) => w.word)).toEqual([]);
  });

  it('hides every dagesh but the one in ב כ פ (and Shuruk, a vowel letter)', () => {
    for (const w of lesson.words) {
      for (const l of w.letters) {
        if (l.letter.includes('\u05BC') && l.letter !== nfc('וּ')) expect('בכךפף', w.word).toContain(l.letter[0]);
      }
    }
  });

  it('shows the hataf vowels, which are said', () => {
    expect(lesson.words.some((w) => w.letters.some((l) => HATAF.test(l.letter)))).toBe(true);
  });
});

describe('reading a word with its vowels', () => {
  it.each([
    ['בְּרֵאשִׁית', ['bereshit', "bere'shit"]],
    ['אֱלֹהִים', ['elohim', 'elohiym', "'elohim"]],
    ['וַיְהִי', ['vayhi', 'vayhiy']],
    ['בָּרָא', ['bara', "bara'"]],
    ['הַמַּיִם', ['hamayim', 'hammayim']],
  ])('%s', (w, answers) => {
    for (const a of answers) expect(isRight(word(w), a), a).toBe(true);
  });

  it('takes ẖ for ח, not h', () => {
    const item = lesson.words.find((w) => w.letters.some((l) => l.letter.startsWith('ח')))!;
    const typed = item.letters.map((l) => l.translit).join('');
    expect(isRight(item, typed)).toBe(true);
    expect(isRight(item, typed.replace(/ẖ/g, 'h'))).toBe(false);
  });

  it('takes a vocal Sheva after a long vowel only typed, though Modern Hebrew leaves it out', () => {
    expect(isRight(word('שֹׁפְטֵי'), 'shofete')).toBe(true);
    expect(isRight(word('שֹׁפְטֵי'), 'shofte')).toBe(false);
  });

  it('hides a silent Sheva some readers say, and takes it typed or left out', () => {
    expect(nfc(word('מַלְכֵי').word)).toBe(nfc('מַלכֵי'));
    expect(word('מַלְכֵי').translit).toBe('malkhe');
    expect(isRight(word('מַלְכֵי'), 'malkhe')).toBe(true);
    expect(isRight(word('מַלְכֵי'), 'malekhe')).toBe(true);
    expect(isRight(word('מַלְכִּי'), 'maleki')).toBe(false);
    // Nothing on the page explains the e, so the ל is shown as l only.
    expect(shownReadings(word('מַלְכֵי').letters[1])).toEqual(['l']);
  });

  it('hides the silent Sheva after a stressed long vowel', () => {
    expect(nfc(word('לָיְלָה').word)).toBe(nfc('לָילָה'));
    expect(isRight(word('לָיְלָה'), 'layla')).toBe(true);
  });

  it('takes a silent final He typed or left out', () => {
    expect(isRight(word('לָיְלָה'), 'laylah')).toBe(true);
  });

  it("doesn't take the word without its vowels", () => {
    expect(isRight(word('בְּרֵאשִׁית'), 'brshyt')).toBe(false);
  });
});

describe('isLettersOnly', () => {
  it('spots the letters typed without vowels', () => {
    expect(isLettersOnly(word('בְּרֵאשִׁית'), 'brshyt')).toBe(true);
    expect(isLettersOnly(word('בְּרֵאשִׁית'), "br'shyt")).toBe(true);
  });

  it("isn't fooled by a right answer or a wrong one", () => {
    expect(isLettersOnly(word('בְּרֵאשִׁית'), 'bereshit')).toBe(false);
    expect(isLettersOnly(word('בְּרֵאשִׁית'), 'bereshat')).toBe(false);
  });
});

describe('findVowelSlip', () => {
  it('names the one vowel read wrong', () => {
    const slip = findVowelSlip(word('בָּרָא'), 'bera');
    expect(slip?.index).toBe(0);
    expect(slip?.typed).toBe('e');
    expect(slip?.part.vowel?.translit).toBe('a');
  });

  it('counts a left out vowel', () => {
    expect(findVowelSlip(word('בָּרָא'), 'bra')?.typed).toBe('');
  });

  it('counts a vowel letter like a vowel mark, left out or read as another vowel', () => {
    const slip = findVowelSlip(word('טוֹב'), 'tv');
    expect(slip).toMatchObject({ index: 1, typed: '', part: { letter: { name: 'Holam vav', translit: 'o' } } });
    expect(slip?.part.vowel).toBeUndefined();
    expect(findVowelSlip(word('טוֹב'), 'tav')).toMatchObject({ index: 1, typed: 'a' });
    // Only the vowel is off in the breakdown, too.
    expect(readLetters(word('טוֹב'), 'tav', lesson.known.map((k): WordLetter => ({ letter: k.id, name: k.name, translit: k.translit, also: k.also }))).map((r) => r.typed)).toEqual(['t', 'a', 'v']);
    expect(findVowelSlip(word('טוֹב'), 'tov')).toBeNull();
    expect(findVowelSlip(word('טוֹב'), 'dv')).toBeNull();
  });

  it('names the letter the breakdown marks, when leaving out either of two vowels would read the same', () => {
    const letters = lesson.known.map((k): WordLetter => ({ letter: k.id, name: k.name, translit: k.translit, also: k.also }));
    const item = word('וַיַּעַשׂ');
    const slip = findVowelSlip(item, 'vayyas', letters)!;
    const off = readLetters(item, 'vayyas', letters).flatMap((r, i) => (r.right ? [] : [i]));
    expect(off).toEqual([slip.index]);
    expect(slip.typed).toBe('');
  });

  it("isn't a slip when it's right, or more than one vowel is off", () => {
    expect(findVowelSlip(word('בָּרָא'), 'bara')).toBeNull();
    expect(findVowelSlip(word('בָּרָא'), 'beri')).toBeNull();
    expect(findVowelSlip(word('בָּרָא'), 'dara')).toBeNull();
  });
});

describe('findPointedMixUp', () => {
  // The letters as the practice knows them by now: a bare כ is Khaf, `kh`, and `k` is כּ.
  const table = lesson.known.map((k): WordLetter => ({ letter: k.id, name: k.name, translit: k.translit, also: k.also }));
  it('spots a look-alike read with the right vowel', () => {
    expect(findPointedMixUp(word('בָּרָא'), 'kara', table, LOOK_ALIKES)?.readAs.letter).toBe(nfc('כּ'));
    expect(findPointedMixUp(word('כֵן'), 'ven', table, LOOK_ALIKES)?.readAs.letter).toBe('ב');
    expect(findPointedMixUp(word('גוֹיִם'), 'govim', table, LOOK_ALIKES)?.readAs.letter).toBe('ו');
  });

  it('only spots pairs that have a hint', () => {
    const hints = new Set(mixUpPairs(table, LOOK_ALIKES));
    for (const [w, typed] of [['בָּרָא', 'khara'], ['טוֹב', 'tzv'], ['טוֹב', 'tyv']] as const) {
      const mixUp = findPointedMixUp(word(w), typed, table, LOOK_ALIKES);
      if (mixUp) expect(hints.has(lookAlikeKey(mixUp.letter.letter, mixUp.readAs.letter)), typed).toBe(true);
    }
  });

  it('lines a look-alike up with its own letter in the breakdown', () => {
    expect(readLetters(word('כֵן'), 'ven', table).map((r) => r.typed)).toEqual(['ve', 'n']);
  });

  it('explains a look-alike in the note of the letter with its vowel', () => {
    const noted = (w: string, typed: string) => {
      const item = word(w);
      return mixUpReading(item, readLetters(item, typed, table), findPointedMixUp(item, typed, table, LOOK_ALIKES)!)?.letter;
    };
    expect(noted('חַיָּה', 'haya')).toMatchObject({ letter: nfc('חַ'), name: 'Het with Patah' });
    expect(noted('דֶּרֶךְ', 'dedekh')).toMatchObject({ letter: nfc('רֶ'), name: 'Resh with Seggol' });
  });

  it("isn't a mix-up when the answer is right", () => {
    expect(findPointedMixUp(word('בָּרָא'), 'bara', table, LOOK_ALIKES)).toBeNull();
  });
});

describe('Vowel Mark Exceptions', () => {
  const exceptions = lessonsIn(buildCourse(course, courseLetters, vowels)).find((l) => l.id === 'exceptions')!;
  const sightReading = exceptions.exercises.flat().find((e) => e.kind === 'words');
  const words = sightReading?.kind === 'words' ? sightReading.words : [];
  /** The lesson file's words, in its order (mixed, so the exceptions take turns). */
  const listed = sightReading ? sightReading.source.text.split('\n').filter((l) => l.startsWith('- ')).map((l) => nfc(l.slice(2).trim())) : [];
  const exception = (w: string): WordItem => {
    const i = listed.indexOf(nfc(w));
    if (i < 0) throw new Error(`${w} isn't in the lesson's sight reading`);
    return words[i];
  };
  const KATAN = '\u05C7';

  it('asks every word Sight Reading Vowels leaves out, with its vowels', () => {
    expect([...listed].sort()).toEqual(EXCEPTION_WORDS.map((w) => nfc(w.word)).sort());
    expect(words.every((w) => w.pointed)).toBe(true);
    expect(words.filter((w) => !w.gloss?.trim()).map((w) => w.word)).toEqual([]);
    const bank = new Set(VOWEL_WORDS.map((w) => nfc(w.word).replaceAll(KATAN, '\u05B8')));
    expect(EXCEPTION_WORDS.filter((w) => bank.has(nfc(w.word).replaceAll(KATAN, '\u05B8')))).toEqual([]);
  });

  it.each([
    ['רוּחַ', ['ruaẖ', 'ruaḥ']],
    ['וְרוּחַ', ['veruaẖ']],
    ['רָקִיעַ', ['rakia', "rakia'", 'rakiya']],
    ['בִּרְקִיעַ', ['birkia']],
    ['זֹרֵעַ', ['zorea']],
    ['יַצְלִיחַ', ['yatsliaẖ']],
    [`כ\u05BC${KATAN}ל`, ['kol']],
    [`כ${KATAN}ל`, ['khol']],
    [`וּבְכ${KATAN}ל`, ['uvekhol']],
    ['יְהוָה', ['adonay', 'adonai', "'adonay"]],
  ])('reads %s', (w, answers) => {
    for (const a of answers) expect(isRight(exception(w), a), a).toBe(true);
  });

  it("doesn't take the rules' reading", () => {
    expect(isRight(exception('רוּחַ'), 'ruẖa')).toBe(false);
    expect(isRight(exception(`כ\u05BC${KATAN}ל`), 'kal')).toBe(false);
    expect(isRight(exception('יְהוָה'), 'yehvah')).toBe(false);
    expect(isRight(exception('רוּחַ'), 'ruah')).toBe(false);
  });

  it('shows a kamats katan as a Kamats', () => {
    expect(exception(`כ\u05BC${KATAN}ל`).word).toBe(nfc('כָּל'));
    expect(exception('בִּרְקִיעַ').word).toBe(nfc('בִּרקִיעַ'));
  });

  it('calls a furtive Patah read after its letter a near miss', () => {
    expect(findFurtiveSwap(exception('רוּחַ'), 'ruẖa')?.letter.letter).toBe('ח');
    expect(findFurtiveSwap(exception('רוּחַ'), 'ruaẖ')).toBeNull();
    expect(findFurtiveSwap(exception('רוּחַ'), 'roẖa')).toBeNull();
    expect(findFurtiveSwap(word('בָּרָא'), 'bara')).toBeNull();
  });

  it('names a kamats katan read `a`', () => {
    const slip = findVowelSlip(exception(`כ\u05BC${KATAN}ל`), 'kal');
    expect(slip?.part.vowel).toEqual({ sign: 'ָ', name: 'Kamats katan', translit: 'o' });
    expect(slip?.typed).toBe('a');
  });

  it('names a furtive Patah read as another vowel, before its letter', () => {
    const slip = findVowelSlip(exception('רוּחַ'), 'ruoẖ');
    expect(slip?.typed).toBe('o');
    expect(slip?.part.vowel?.name).toBe('furtive Patah');
  });

  it('sends back the divine name read by its letters, without counting it', () => {
    for (const typed of ['yehvah', 'yhvh', 'yahweh', 'yhwh', 'jehovah', 'Hashem', 'the LORD']) expect(isDivineNameSpelledOut(exception('יְהוָה'), typed), typed).toBe(true);
    expect(isDivineNameSpelledOut(exception('יְהוָה'), 'adonay')).toBe(false);
    expect(isDivineNameSpelledOut(exception('רוּחַ'), 'yhvh')).toBe(false);
    expect(isLettersOnly(exception('יְהוָה'), 'yhvh')).toBe(false);
    expect(findVowelSlip(exception('יְהוָה'), 'a')).toBeNull();
  });
});
