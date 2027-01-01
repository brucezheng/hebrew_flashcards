// What a learner reads right after each kind of answer in Sight Reading: a word
// letter by letter, a syllable at a time or whole, and a line of a verse. Each
// answer goes through the same functions the practices use, and its sheet is
// read as it's rendered, so no note can go missing unnoticed. (feedback.test.ts
// does the same for the lessons.)

import { createElement, Fragment, type ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { findCopy, ui, type UiKey } from '../copy/content';
import { courseLetters, vowels } from '../data/alphabet';
import { course, LOOK_ALIKES } from '../data/course';
import { readerPassages } from '../data/readerPassages';
import { nfc } from '../engine/hebrew';
import { buildCourse, lessonsIn, type Exercise } from '../engine/lessons';
import { checkPhrase, isRightOnLine, startPhrasePractice, type Phrase, type PhraseVerse } from '../engine/phraseReading';
import { findPointedMixUp } from '../engine/pointedWords';
import { splitWord } from '../engine/syllables';
import { findMixUp, letterItem, lookAlikeKey, readingsOf, startLetterPractice, startPageWords, type WordItem, type WordLetter } from '../engine/words';
import { LineFeedback, PhraseReadingSession, phraseSlip } from './PhraseReading';
import { FeedbackSheet, type Feedback } from './Question';
import { readAnswer, syllableFeedback, SyllableReadingSession, syllableSlip } from './SyllableReading';
import { TranslitAnswer } from './TranslitAnswer';
import { wordFeedback, WordPracticeSession, wordSlip } from './WordPractice';

const lessons = lessonsIn(buildCourse(course, courseLetters, vowels));
const lesson = (id: string) => lessons.find((l) => l.id === id)!;
/** The words a practice asks: a lesson's own, or those on its page (`exceptions`). */
function bankOf(id: string) {
  const l = lesson(id);
  const pages = l.exercises.flat().filter((e): e is Extract<Exercise, { kind: 'words' }> => e.kind === 'words');
  return { words: l.words.length > 0 ? l.words : pages.flatMap((e) => e.words), items: l.words.length > 0 ? l.known : pages[0].known };
}
const wordIn = (id: string, word: string): WordItem => {
  const found = bankOf(id).words.find((w) => nfc(w.word) === nfc(word));
  if (!found) throw new Error(`${word} isn't in ${id}`);
  return found;
};
const knownIn = (id: string) => bankOf(id).items.map((k): WordLetter => ({ letter: k.id, name: k.name, translit: k.translit, also: k.also }));

const noop = () => {};
/** HTML as words: tags out, and each mark in it kept apart. */
const words = (html: string) =>
  html
    .replace(/<[^>]+>/g, ' ')
    .replaceAll('\u200B', '')
    .replaceAll('&quot;', '"')
    .replaceAll('&#x27;', "'")
    .replaceAll('&#39;', "'")
    .replaceAll('&amp;', '&')
    .replace(/\s+/g, ' ')
    .trim();
/** A piece of copy as it reads on the page. */
const copyText = (text: string) => words(text.replace(/[`*]/g, ' '));
const said = (key: UiKey) => copyText(ui(key).text);

function read(element: ReactElement) {
  const html = renderToStaticMarkup(element);
  return {
    html,
    text: words(html),
    result: /data-result="(\w+)"/.exec(html)?.[1],
    /** Each letter or syllable, as marked: "right", "missed" (or "shown", or "plain" for a syllable). */
    marks: [...html.matchAll(/data-state="(\w+)"/g)].map((m) => m[1]),
    /** The letters that have a row of their own. */
    rows: [...html.matchAll(/class="letter-row" data-letter="([^"]*)"/g)].map((m) => m[1]),
    /** What there is to compare: how many pairs of tiles. */
    pairs: html.split('class="compare-tiles"').length - 1,
    has: (testId: string) => html.includes(`data-testid="${testId}"`),
  };
}

type Read = ReturnType<typeof read>;

/** A sheet is announced, ends with the way on, and has nothing red, struck out or scored. */
function wellFormed(sheet: Read) {
  // A missed word of a verse, looked at closely, is closed rather than gone on from.
  expect(sheet.text).toMatch(/(Continue|Close) Enter$/);
  expect(sheet.html).toContain('role="status"');
  expect(sheet.text).toMatch(/^(Correct|Not quite|Close!|Here's how it reads)/);
  expect(sheet.text).not.toMatch(/\b(wrong|incorrect|failed|mistake)\b/i);
  expect(sheet.text).not.toMatch(/undefined|null|[{}]/);
  expect(sheet.html).not.toMatch(/class="[^"]*\b(again|wrong)\b|<s\b|<del\b/);
}

const sheet = (feedback: Feedback) => {
  const shown = read(createElement(FeedbackSheet, { ...feedback, onContinue: noop }));
  wellFormed(shown);
  return shown;
};

/** A word, letter by letter. `null` is "I don't know". */
const letters = (id: string, word: string, answer: string | null, letterOnly = false) => {
  const item = letterOnly ? letterItem(wordIn(id, word).letters[0]) : wordIn(id, word);
  return sheet(wordFeedback({ item, answer: answer ?? '', gaveUp: answer === null, letterOnly, known: knownIn(id), lookAlikes: LOOK_ALIKES }));
};
const [LETTERS, WORDS, POINTED, EXCEPTIONS, SYLLABLES, FULL] = ['sight-reading-letters', 'transliteration', 'sight-reading-vowels', 'exceptions', 'sight-reading-syllables', 'full-sight-reading'];

/** How the note on a Yod typed as an apostrophe starts. */
const YOD_NOTE = "Doesn't י look a lot like an apostrophe? However, it's Yod ( y )!";

/** A word a syllable at a time, or whole in Full Sight Reading. */
const syllables = (id: string, word: string, answer: string | null, alsoRight?: typeof isRightOnLine) => {
  const item = wordIn(id, word);
  const split = item.pointed?.divine ? null : splitWord(item);
  const gaveUp = answer === null;
  const reading = readAnswer({ item, word: split, answer: answer ?? '', gaveUp, full: id === FULL, alsoRight });
  return sheet(syllableFeedback({ item, word: split, reading, gaveUp, known: knownIn(id), lookAlikes: LOOK_ALIKES }));
};

describe('a word, letter by letter: right', () => {
  it('Correct, how it was typed, and every letter checked', () => {
    const b = letters(WORDS, 'טוב', 'tvb');
    expect(b.result).toBe('right');
    expect(b.text).toMatch(/^Correct טוב is tvb/);
    expect(b.marks).toEqual(['right', 'right', 'right']);
    // Either sound is right, and the one they typed is first on its tile.
    expect(b.text).toContain('b/v');
    expect(letters(WORDS, 'טוב', 'tvv').text).toMatch(/is tvv .*v\/b/);
    expect(b.rows).toEqual([]);
  });

  it('says what it means, for a screen reader, and any note on that', () => {
    expect(letters(WORDS, 'טוב', 'tvb').text).toContain(said('quiz.word-meaning-lead'));
    const et = letters(WORDS, 'את', "'t");
    expect(et.text).toContain(copyText(findCopy('word-notes.md', 'את')!.text));
  });

  it('takes letters that can go untyped, and doubled ones, either way', () => {
    for (const typed of ['bara', "bara'"]) expect(letters(POINTED, 'בָּרָא', typed).result).toBe('right');
    for (const typed of ['hamayim', 'hammayim']) expect(letters(FULL, 'הַמַּיִם', typed).result).toBe('right');
  });

  it('a letter on its own: every way it reads, with no tiles', () => {
    const b = letters(LETTERS, 'ב', 'v', true);
    expect(b.text).toMatch(/^Correct ב is b or v/);
    expect(b.marks).toEqual([]);
  });

  it("God's name: no letters to break it into", () => {
    const name = letters(EXCEPTIONS, 'יְהוָה', 'adonay');
    expect(name.result).toBe('right');
    expect(name.marks).toEqual([]);
    expect(name.text).toContain('the LORD');
  });
});

describe('a word, letter by letter: missed', () => {
  it('several letters: what was typed for each, and a row for each', () => {
    const all = letters(WORDS, 'אלהים', 'zzzzz');
    expect(all.text).toMatch(/^Not quite אלהים is 'lhym/);
    expect(all.marks).toEqual(Array(5).fill('missed'));
    expect(all.text.match(/you: z/g)).toHaveLength(5);
    expect(all.rows).toEqual(['א', 'ל', 'ה', 'י', 'ם']);
    for (const letter of ['Alef', 'Lamed', 'He', 'Yod', 'Final Mem']) expect(all.html).toContain(`Say ${letter}`);
    expect(all.text).toContain('l as in "let"');
  });

  it('a letter left out: its tile says so', () => {
    const out = letters(WORDS, 'אלהים', 'lhym');
    expect(out.marks[0]).toBe('missed');
    expect(out.text).toContain('you: –');
    expect(out.html).toContain('you typed nothing');
  });

  it('one letter read as a look-alike: Close!, both letters, how it sounds, and the hint', () => {
    const near = letters(WORDS, 'את', "'h");
    expect(near.text).toMatch(/^Close! את is 't/);
    expect(near.has('word-mixup')).toBe(true);
    expect(near.pairs).toBe(1);
    expect(near.text).toMatch(/You read ת \( ?Tav t ?\) as ה \( ?He h ?\)/);
    expect(near.text).toContain('t as in "top"');
    expect(near.html).toContain('Say Tav');
    expect(near.text).toContain('Your answer');
    expect(near.text).toContain(copyText(findCopy('look-alikes.md', lookAlikeKey('ת', 'ה'))!.text));
  });

  it.each([
    ['dagesh', 'בּין', 'vyn', 'b', 'Bet'],
    ['shin-sin', 'עשׂב', "'shv", 's', 'Sin'],
  ])('a letter read as itself without its mark (%s): which to type', (id, word, typed, translit, name) => {
    const variant = letters(id, word, typed);
    expect(variant.text).toMatch(/^Close!/);
    expect(variant.pairs).toBe(1);
    expect(variant.text).toContain(copyText(ui('quiz.word-variant-sound').text.replace('{translit}', translit).replace('{name}', name)));
  });

  it('Yod typed as an apostrophe', () => {
    expect(letters(WORDS, 'ימים', "'mym").text).toContain(YOD_NOTE);
    expect(letters(LETTERS, 'י', "'", true).text).toContain(YOD_NOTE);
  });

  it('a near miss in one letter beside a row for another: both are there', () => {
    const both = letters(POINTED, 'עוֹף', 'tsof');
    expect(both.text).toMatch(/^Close! עוֹף is of/);
    // The note on Ayin, which lined up as read right, stands on its own...
    expect(both.has('word-mixup')).toBe(true);
    expect(both.pairs).toBe(1);
    expect(both.text).toMatch(/You read ע .*Ayin.* as צ .*Tsade/);
    expect(both.text).toContain(copyText(findCopy('look-alikes.md', lookAlikeKey('ע', 'צ'))!.text));
    // ...over the row for the letter that's marked.
    expect(both.rows).toEqual(['וֹ']);
    expect(both.text.indexOf('You read ע')).toBeLessThan(both.text.indexOf('Holam vav'));
  });

  it('three things at once: the Yod note, a row, and the furtive Patah in it', () => {
    const three = letters(EXCEPTIONS, 'רָקִיעַ', "raki'a");
    expect(three.text).toMatch(/^Close!/);
    expect(three.text).toContain(YOD_NOTE);
    expect(three.rows).toHaveLength(1);
    expect(three.text).toContain('Ayin');
    expect(three.has('word-furtive')).toBe(true);
    expect(three.text).toContain("That Patah at the end is a furtive one, so it's said before the ע");
  });

  it('one vowel read as another: which it is, beside the marks that say what was typed', () => {
    const slip = letters(POINTED, 'בָּרָא', 'bera');
    expect(slip.text).toMatch(/^Close!/);
    expect(slip.has('word-vowel-slip')).toBe(true);
    expect(slip.text).toContain('You read בָּ as be . Kamats is a .');
    expect(slip.pairs).toBe(1);
    expect(slip.text).toContain('Tsere, Seggol');
  });

  it('one vowel left out: beside the letter with none', () => {
    const out = letters(POINTED, 'בָּרָא', 'bra');
    expect(out.text).toContain('You read בָּ without its vowel. Kamats is a .');
    expect(out.text).toContain(said('by-syllable.no-vowel'));
    expect(out.pairs).toBe(1);
  });

  it('a vowel letter left out, or a kamats katan: its note, with no marks to compare', () => {
    const vav = letters(POINTED, 'טוֹב', 'tv');
    expect(vav.text).toContain('You left out וֹ . It spells a vowel: Holam vav is o .');
    expect(vav.pairs).toBe(0);
    const katan = letters(EXCEPTIONS, 'כָּל', 'kal');
    expect(katan.text).toContain('This is an exception!');
    expect(katan.pairs).toBe(0);
  });

  it('a furtive Patah: read after its letter, or as another vowel', () => {
    const after = letters(EXCEPTIONS, 'רוּחַ', 'ruẖa');
    expect(after.text).toMatch(/^Close!/);
    expect(after.has('word-furtive')).toBe(true);
    const other = letters(EXCEPTIONS, 'רוּחַ', 'rueẖ');
    expect(other.text).toContain('Furtive Patah is a .');
    expect(other.pairs).toBe(0);
  });

  it("God's name: the custom, and no letters", () => {
    const name = letters(EXCEPTIONS, 'יְהוָה', 'elohim');
    expect(name.has('word-divine-name-miss')).toBe(true);
    expect(name.text).toContain("This one isn't sounded out.");
    expect(name.marks).toEqual([]);
    expect(name.rows).toEqual([]);
  });

  it('a letter on its own: its row, or both letters when it was a look-alike', () => {
    const other = letters(LETTERS, 'ב', 'm', true);
    expect(other.text).toMatch(/^Not quite ב is b or v/);
    expect(other.rows).toEqual(['ב']);
    expect(other.marks).toEqual([]);
    const near = letters(LETTERS, 'ב', 'k', true);
    expect(near.text).toMatch(/^Close!/);
    expect(near.pairs).toBe(1);
    expect(near.text).toContain('b as in');
  });

  it.each([WORDS, 'sight-reading-variants', POINTED, 'sight-reading-vowels-2'])('every look-alike, in every word (%s): Close!, both letters and their hint', (id) => {
    const known = knownIn(id);
    let near = 0;
    for (const item of bankOf(id).words) {
      const parts = item.letters.map((l) => readingsOf(l)[0]);
      for (const [i, { letter }] of item.letters.entries()) {
        const bare = item.pointed?.parts[i].letter ?? item.letters[i];
        const group = LOOK_ALIKES.find((g) => g.some((x) => nfc(x) === nfc(item.pointed ? bare.letter : letter)));
        const other = known.find((k) => k.letter !== bare.letter && group?.some((x) => nfc(x) === nfc(k.letter)));
        if (!other) continue;
        const answer = parts.map((p, at) => (at === i ? p.replace(bare.translit, other.translit) : p)).join('');
        const mixUp = (item.pointed ? findPointedMixUp : findMixUp)(item, answer, known, LOOK_ALIKES);
        if (!mixUp) continue;
        near++;
        const told = sheet(wordFeedback({ item, answer, known, lookAlikes: LOOK_ALIKES }));
        const hint = findCopy('look-alikes.md', lookAlikeKey(mixUp.letter.letter, mixUp.readAs.letter));
        expect(told.text.startsWith('Close!'), `${item.word} ${answer}`).toBe(true);
        expect(told.has('word-mixup'), `${item.word} ${answer}`).toBe(true);
        expect(told.pairs).toBe(1);
        if (hint) expect(told.text).toContain(copyText(hint.text));
      }
    }
    expect(near).toBeGreaterThan(20);
  });
});

describe('"I don’t know"', () => {
  it('a word: a row for every letter, and nothing marked', () => {
    const shown = letters(WORDS, 'אלהים', null);
    expect(shown.result).toBe('shown');
    expect(shown.text).toMatch(/^Here's how it reads אלהים is 'lhym/);
    expect(shown.rows).toHaveLength(5);
    expect(shown.marks).toEqual([]);
    expect(shown.text).not.toContain('you:');
    expect(letters(POINTED, 'בָּרָא', null).rows).toHaveLength(3);
    expect(letters(LETTERS, 'ב', null, true).rows).toEqual(['ב']);
  });

  it('syllables: how they split, and every rule behind it', () => {
    const shown = syllables(SYLLABLES, 'בְּרֵאשִׁית', null);
    expect(shown.text).toMatch(/^Here's how it reads בְּרֵאשִׁית is be-re-shit/);
    expect(shown.marks).toEqual(['plain', 'plain', 'plain']);
    expect(shown.html.split('split-note').length - 1).toBe(2);
    expect(syllables(FULL, 'הַמַּיִם', null).text).toContain('doubled');
    expect(syllables(FULL, 'רוּחַ', null).html).toContain('split-note');
  });

  it("God's name: the custom", () => {
    expect(letters(EXCEPTIONS, 'יְהוָה', null).has('word-divine-name-miss')).toBe(true);
    expect(syllables(FULL, 'יְהוָה', null).has('word-divine-name-miss')).toBe(true);
  });
});

describe('a word by its syllables: right', () => {
  it.each([
    [SYLLABLES, 'הַשָּׁמַיִם', 'has-sha-ma-yim'],
    [FULL, 'הַשָּׁמַיִם', 'hashamayim'],
    [FULL, 'בְּרֵאשִׁית', 'bereshit'],
    [FULL, 'בְּרֵאשִׁית', 'be-re-shit'],
  ])('%s: Correct, its syllables, and what it means', (id, word, typed) => {
    const right = syllables(id, word, typed);
    expect(right.text).toMatch(/^Correct/);
    expect(new Set(right.marks)).toEqual(new Set(['plain']));
    expect(right.text).toContain(said('quiz.word-meaning-lead'));
    expect(right.rows).toEqual([]);
  });

  it("God's name, either way it's written", () => {
    for (const typed of ['adonay', 'adonai']) expect(syllables(FULL, 'יְהוָה', typed).result).toBe('right');
  });

  it('back on its own in a verse, a doubled letter typed once is right, as it is on its line', () => {
    expect(syllables(FULL, 'הַמַּיִם', 'hamayim').result).toBe('missed');
    expect(syllables(FULL, 'הַמַּיִם', 'hamayim', isRightOnLine).result).toBe('right');
  });
});

describe('a word by its syllables: missed', () => {
  it('what was typed for each syllable, or which are off when there are more or fewer', () => {
    const kara = syllables(SYLLABLES, 'בָּרָא', 'ka-ra');
    expect(kara.marks).toEqual(['missed', 'right']);
    expect(kara.text).toContain('you: ka');
    expect(syllables(SYLLABLES, 'בָּרָא', 'ka-ra-ma').text).not.toContain('you:');
  });

  it.each([
    [SYLLABLES, 'ma-ve-dil'],
    [FULL, 'mavedil'],
  ])('a silent Sheva said (%s): both ways, which is which, and why', (id, typed) => {
    const sheva = syllables(id, 'מַבְדִּיל', typed);
    expect(sheva.text).toContain(said('by-syllable.sheva-as-vocal'));
    expect(sheva.pairs).toBe(1);
    expect(sheva.html).toContain('kind-chip silent');
    expect(sheva.html).toContain('kind-chip vocal');
    expect(sheva.text).toContain('Its Sheva is silent.');
  });

  it('a vocal Sheva left out', () => {
    const sheva = syllables(SYLLABLES, 'בְּרֵאשִׁית', 'bre-shit');
    expect(sheva.text).toContain(said('by-syllable.sheva-as-silent'));
    expect(sheva.pairs).toBe(1);
  });

  it('a doubled letter typed once: where it belongs, and why', () => {
    const kept = syllables(SYLLABLES, 'הַמַּיִם', 'ha-ma-yim');
    expect(kept.text).toContain(said('by-syllable.kept-together'));
    expect(kept.text).toContain(said('by-syllable.doubled'));
    expect(kept.pairs).toBe(1);
    expect(syllables(FULL, 'הַמַּיִם', 'hamayim').text).toContain(said('full.said-once'));
  });

  it('one typed twice that isn’t doubled: a reason for each kind', () => {
    const why = [
      ['בָּרָא', 'bar-ra'],
      ['מַבְדִּיל', 'mav-ddil'],
      ['בְּרֵאשִׁית', 'bbe-re-shit'],
    ].map(([word, typed]) => {
      const twice = syllables(SYLLABLES, word, typed);
      expect(twice.text).toContain(said('by-syllable.typed-twice'));
      expect(twice.pairs).toBe(1);
      return twice.text.slice(twice.text.lastIndexOf('Your answer'));
    });
    expect(new Set(why).size).toBe(3);
  });

  it('a look-alike, and any other letter', () => {
    const near = syllables(FULL, 'בְּרֵאשִׁית', 'kereshit');
    expect(near.text).toMatch(/^Close!/);
    expect(near.text).toContain('You read it as Kaf:');
    expect(near.text).toContain(copyText(findCopy('look-alikes.md', lookAlikeKey('בּ', 'כּ'))!.text));
    const other = syllables(SYLLABLES, 'בָּרָא', 'ma-ra');
    expect(other.text).toContain('You read it as m :');
    expect(other.pairs).toBe(1);
  });

  it('a vowel read as another, or left out', () => {
    const other = syllables(SYLLABLES, 'בָּרָא', 'be-ra');
    expect(other.text).toContain('You read its Kamats as e :');
    expect(other.text).toContain('Tsere, Seggol');
    const out = syllables(SYLLABLES, 'בָּרָא', 'b-ra');
    expect(out.text).toContain('You left out its Kamats:');
    expect(out.text).toContain(said('by-syllable.no-vowel'));
  });

  it('a kamats katan, a furtive Patah and God’s name: each its own note', () => {
    expect(syllables(FULL, 'כָּל', 'kal').text).toContain('This is an exception!');
    const furtive = syllables(FULL, 'רוּחַ', 'ruẖa');
    expect(furtive.text).toMatch(/^Close!/);
    expect(furtive.has('word-furtive')).toBe(true);
    const name = syllables(FULL, 'יְהוָה', 'elohim');
    expect(name.has('word-divine-name-miss')).toBe(true);
    expect(name.marks).toEqual([]);
  });

  it('more than two letters off: a row each, with nothing beside them', () => {
    const many = syllables(SYLLABLES, 'הַכּוֹכָבִים', 'mo-so-la-gan');
    expect(many.text).toMatch(/^Not quite/);
    expect(many.rows).toHaveLength(5);
    expect(many.pairs).toBe(0);
  });

  it('more than two off, one of them a Sheva: it keeps its explanation among the plain rows', () => {
    const many = syllables(SYLLABLES, 'וּלֲהַבְדִּיל', 'mo-sa-ge-ve-nol');
    expect(many.rows.length).toBeGreaterThan(2);
    expect(many.pairs).toBe(1);
    expect(many.text).toContain(said('by-syllable.sheva-as-vocal'));
    expect(many.text).toContain('Its Sheva is silent.');
  });

  it('every sound right, split in another place: the word both ways, and why', () => {
    for (const [id, word, typed] of [
      [SYLLABLES, 'מַבְדִּיל', 'ma-vdil'],
      [FULL, 'מַבְדִּיל', 'mavd-il'],
      [SYLLABLES, 'אֱלֹהִים', 'e-lo-hi-ym'],
    ]) {
      const split = syllables(id, word, typed);
      expect(split.text).toMatch(/^Close!/);
      expect(split.has('split-compare')).toBe(true);
      expect(split.text).toContain('Every sound is right!');
      expect(split.text).toContain(`${typed} Your answer`);
      expect(split.text.split('Your answer').pop()!.length).toBeGreaterThan(40);
    }
  });

  it('a doubled letter and the split, both off: both are explained', () => {
    const both = syllables(SYLLABLES, 'הַמַּיִם', 'ha-may-im');
    expect(both.rows).toHaveLength(1);
    expect(both.text).toContain(said('by-syllable.kept-together'));
    expect(both.has('split-compare')).toBe(true);
    expect(both.pairs).toBe(2);
    expect(both.text).toContain('יִ has a vowel of its own, so a new syllable starts there.');
  });

  it('says something about any miss, in every word', () => {
    for (const id of [SYLLABLES, FULL]) {
      for (const item of bankOf(id).words) {
        const miss = syllables(id, item.word, 'zu-zu');
        expect(miss.result, item.word).toBe('missed');
        expect(miss.rows.length > 0 || miss.has('word-divine-name-miss') || miss.has('split-compare'), item.word).toBe(true);
      }
    }
  });
});

describe('a line of a verse', () => {
  const id = 'reading-genesis-1';
  const verses = (of: string) => (lesson(of).rounds as unknown as { phrases: { phrases: Phrase[] }[] }).phrases;
  const line = (phrase: Phrase, typed: string[], lit: number | null = null, of = id, closes = false) => {
    const shown = read(createElement(LineFeedback, { phrase, typed, right: checkPhrase(phrase, typed), lit, closes, known: knownIn(of), lookAlikes: LOOK_ALIKES, onContinue: noop }));
    wellFormed(shown);
    return shown;
  };
  const first = verses(id)[0].phrases[0];
  const reads = first.words.map((w) => w.item.translit);

  it('says how it went, and how each missed word reads, to a screen reader only: the words on the page show it', () => {
    const right = line(first, reads);
    expect(right.text).toBe('Correct. Continue Enter');
    const missed = line(first, ['bereshit', 'bra', 'elhim']);
    expect(missed.result).toBe('missed');
    expect(missed.text).toBe('Not quite. בָּרָא is bara. אֱלֹהִים is elohim. Continue Enter');
    // A missed word, tapped: on a phone the button closes it, back to the verse; on a wider screen it goes on.
    expect(line(first, ['bereshit', 'bra', 'elhim'], 1, id, true).text.endsWith('Close Enter')).toBe(true);
    expect(line(first, ['bereshit', 'bra', 'elhim'], 1).text.endsWith('Continue Enter')).toBe(true);
    for (const shown of [right, missed]) {
      expect(shown.html).not.toContain('sheet-head');
      expect(shown.html).toContain('class="visually-hidden" data-testid="phrase-status"');
    }
  });

  it('a missed word, tapped: to hear, its English, what was typed over how it reads, and why', () => {
    const look = line(first, ['bereshit', 'bara', 'elhim'], 2);
    expect(look.has('phrase-look')).toBe(true);
    expect(look.html).toContain('Hear אֱלֹהִים');
    expect(look.text).toMatch(/God You typed elhim אֱלֹהִים is elohim/);
    expect(look.has('typed-compare')).toBe(true);
    expect(look.marks).toEqual(['right', 'missed', 'right', 'right', 'right']);
    expect(look.rows).toHaveLength(1);
    expect(look.has('word-vowel-slip')).toBe(true);
  });

  it('a near miss, tapped: Close!, and its note', () => {
    const look = line(first, ['bereshit', 'kara', 'elohim'], 1);
    expect(look.text).toMatch(/^Close!/);
    expect(look.html).not.toContain('sheet-head');
    expect(look.has('word-mixup')).toBe(true);
    expect(look.pairs).toBe(1);
  });

  it('a word read right, tapped: nothing to say, just the way on', () => {
    for (const typed of [['bereshit', 'bra', 'elohim'], reads]) {
      const shown = read(createElement(LineFeedback, { phrase: first, typed, right: checkPhrase(first, typed), lit: 0, known: knownIn(id), lookAlikes: LOOK_ALIKES, onContinue: noop }));
      expect(shown.text).toBe('Continue Enter');
    }
  });

  it("God's name, tapped: in one piece, and the custom", () => {
    const psalms = 'reading-psalms-1-2';
    const phrase = verses(psalms)
      .flatMap((v) => v.phrases)
      .find((p) => p.words.some((w) => w.item.pointed?.divine))!;
    const at = phrase.words.findIndex((w) => w.item.pointed?.divine);
    const look = line(phrase, phrase.words.map((w, i) => (i === at ? 'elohim' : w.item.translit)), at, psalms);
    expect(look.has('typed-compare')).toBe(true);
    expect(look.has('word-divine-name-miss')).toBe(true);
    expect(look.marks).toEqual([]);
  });
});

describe('the task misread, not the Hebrew: a note, and another try', () => {
  const vowelsNote = 'quiz.word-vowels';
  const text = (note: ReturnType<typeof wordSlip>) => note && words(renderToStaticMarkup(createElement(Fragment, null, note)));
  const letter = (word: string, typed: string) => text(wordSlip({ item: letterItem(wordIn(LETTERS, word).letters[0]), typed, letterOnly: true, known: bankOf(LETTERS).items, vowelsNote }));
  const word = (id: string, w: string, typed: string) => text(wordSlip({ item: wordIn(id, w), typed, known: bankOf(id).items, vowelsNote }));
  const bySyllable = (id: string, w: string, typed: string) => {
    const item = wordIn(id, w);
    return text(syllableSlip({ item, word: item.pointed?.divine ? null : splitWord(item), typed, full: id === FULL }));
  };

  it('a word: its vowels typed, or left out, or read left to right', () => {
    expect(word(WORDS, 'טוב', 'tov')).toBe(said('quiz.word-vowels'));
    expect(word(WORDS, 'אלהים', "myhl'")).toBe(said('quiz.word-reversed'));
    expect(word(POINTED, 'בָּרָא', 'br')).toBe(said('quiz.word-letters-only'));
    expect(word(WORDS, 'טוב', 'zzz')).toBeNull();
  });

  it('a letter: its name, both its sounds, or a vowel with it', () => {
    expect(letter('ב', 'bet')).toBe(said('quiz.letter-name'));
    expect(letter('ב', 'bv')).toBe(said('quiz.letter-both'));
    expect(letter('ב', 'ba')).toBe(said('quiz.letter-vowels'));
    for (const typed of ['b', 'v', 'k']) expect(letter('ב', typed)).toBeNull();
  });

  it("God's name, spelled out", () => {
    const note = (item: WordItem) => said('quiz.word-divine-name').replace('{word}', item.word).replace('{answer}', item.translit).replace('{meaning}', item.letters[0].sound ?? '');
    for (const typed of ['yehvah', 'yehovah', 'hashem']) {
      const name = wordIn(FULL, 'יְהוָה');
      expect(note(name)).toContain('adonay "my Lord"');
      expect(word(EXCEPTIONS, 'יְהוָה', typed)).toBe(note(name));
      expect(bySyllable(FULL, 'יְהוָה', typed)).toBe(note(name));
      expect(text(phraseSlip(name, typed))).toBe(note(name));
    }
    // With a Lamed before it (Genesis 4:3), the note asks for what's right there.
    const toName = readerPassages().flatMap((v) => v.verse.words).find((w) => w.item.word === 'לַיהוָה'.normalize('NFC'))!.item;
    for (const typed of ['layhvah', 'lahashem', "l'hashem"]) expect(text(phraseSlip(toName, typed)), typed).toBe(note(toName));
    expect(note(toName)).toContain('ladonay "to my Lord"');
  });

  it('syllables with no hyphens: how to split another word, never this one', () => {
    for (const [asked, typed, example] of [
      ['אֱלֹהִים', 'elohim', 'הָאָרֶץ'],
      ['הָאָרֶץ', "ha'arets", 'בְּרֵאשִׁית'],
    ]) {
      const note = bySyllable(SYLLABLES, asked, typed)!;
      expect(note).toContain('put a hyphen between them');
      expect(note).toContain(example);
      expect(note).not.toContain(asked);
    }
    expect(bySyllable(FULL, 'אֱלֹהִים', 'elohim')).toBeNull();
  });

  it('syllables, or a verse, without their vowels', () => {
    expect(bySyllable(SYLLABLES, 'בְּרֵאשִׁית', 'brsht')).toBe(said('quiz.word-letters-only'));
    expect(bySyllable(FULL, 'בְּרֵאשִׁית', 'brsht')).toBe(said('quiz.word-letters-only'));
    expect(text(phraseSlip(wordIn(FULL, 'בְּרֵאשִׁית'), 'brsht'))).toBe(said('quiz.word-letters-only'));
  });
});

describe('the box, and the run it is in', () => {
  const box = (answer: string | null, feedback?: Feedback) =>
    read(createElement(TranslitAnswer, { answer, right: feedback?.result === 'right', specials: [{ char: "'" }], sendBack: () => null, onAnswer: noop, onGiveUp: noop, onContinue: noop, onExit: noop, feedback }));

  it('asking: the keys, Check, and “I don’t know”, and no sheet', () => {
    const asking = box(null);
    expect(asking.text).toBe("' Check Enter I don't know");
    expect(asking.result).toBeUndefined();
  });

  it('answered: a check, or “Your answer”, or neither when it wasn’t known, and one way on', () => {
    const right = box('b', { result: 'right', head: 'Correct' });
    expect(right.html).toMatch(/class="word-input right".*class="check-icon"/);
    const missed = box('m', { result: 'missed', head: 'Not quite' });
    expect(missed.html).toMatch(/class="word-input yours".*Your answer/);
    const shown = box('', { result: 'shown', head: "Here's how it reads" });
    expect(shown.html).toMatch(/class="word-input"/);
    expect(shown.html).not.toContain('Your answer');
    for (const answered of [right, missed, shown]) {
      expect(answered.html).toMatch(/<button type="submit"[^>]*hidden=""/);
      expect(answered.html).not.toContain('special-key');
      expect(answered.html).not.toContain('give-up');
    }
  });

  it('every practice says how far along it is, and what it is called', () => {
    const run = { words: [], known: [], lookAlikes: LOOK_ALIKES, onFinish: noop, onExit: noop };
    const item = wordIn(WORDS, 'טוב');
    const full = wordIn(FULL, 'הַמַּיִם');
    const [verse, second] = (lesson('reading-genesis-1').rounds as unknown as { phrases: PhraseVerse[] }).phrases;
    const runs: [ReactElement, string][] = [
      [createElement(WordPracticeSession, { ...run, title: 'Words', start: () => startPageWords([item, item]) }), 'Words'],
      [createElement(WordPracticeSession, { ...run, title: 'Letters', start: () => startLetterPractice([wordIn(LETTERS, 'ב'), wordIn(LETTERS, 'ב')]) }), 'Letters'],
      [createElement(SyllableReadingSession, { ...run, title: 'Syllables', start: () => startPageWords([full, full]) }), 'Syllables'],
      [createElement(PhraseReadingSession, { ...run, start: () => startPhrasePractice([verse, second]) }), 'Genesis 1:1'],
    ];
    for (const [session, name] of runs) {
      const { html, text } = read(session);
      expect(html).toContain(`role="group" aria-label="${name}"`);
      expect(text).toMatch(/^1 \/ 2/);
      expect(html).not.toMatch(/mode-badge|session-bar|class="card /);
    }
  });
});
