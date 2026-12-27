// Reading a word a syllable at a time (Sight Reading Syllables): the answer is its
// transliteration with a hyphen between syllables, `be-re-shit` for בְּרֵאשִׁית.
//
// An answer is read in two steps. Its sounds are what's left without the hyphens,
// right or not as in Sight Reading Vowels. When they're right, each hyphen is put
// where it falls among the word's letters, which gives a split to mark the way the
// syllable split practices do (src/engine/syllables.ts). So a word read right but
// split wrong is told apart from one read wrong.

import { DAGESH, nfc, withoutVowel } from './hebrew';
import { findPointedMixUp, findVowelSlip, isLettersOnly, isVavVowel } from './pointedWords';
import { markSplit, syllablesIn, through, type SplitNote, type SplitPart, type SplitWord, type Syllable } from './syllables';
import { isRight, mixUpReading, normalizeAnswer, readingsOf, readLetters, type LetterReading, type MixUp, type PointedPart, type WordItem, type WordLetter } from './words';

const FINAL_LETTERS = new Set(['ך', 'ם', 'ן', 'ף', 'ץ']);

/** What can go between two syllables: a hyphen (or a dash or maqaf typed for one), a dot, or a space. */
const BETWEEN = /[\s\-‐‑‒–—−־·.]+/;

/** An answer's syllables as typed, tidied up: ['be', 're', 'shit']. */
export const typedSyllables = (answer: string): string[] =>
  answer
    .split(BETWEEN)
    .map(normalizeAnswer)
    .filter((s) => s !== '');

/** An answer without its hyphens, to compare the way Sight Reading Vowels does. */
export const withoutHyphens = (answer: string): string => typedSyllables(answer).join('');

/**
 * An answer with a doubled שׁ or צ typed in full. Their spelling is two letters,
 * so doubling just the first (`has-sha` for הַשָּׁ, `yat-tse` for יַצְּ) says the same
 * as `hash-sha`, and isn't an `s` or a `t` read there.
 */
export const withFullDoubles = (word: SplitWord, answer: string): string =>
  word.parts.reduce((typed, part) => {
    const once = doubledLetter(part);
    return once?.length === 2 ? typed.replace(new RegExp(`${once[0]}(?=${BETWEEN.source.replace(/\+$/, '*')}${once})`, 'gi'), once) : typed;
  }, answer);

/** Every way each letter of `item` can be typed so that together they make `typed`. */
function waysToRead(item: WordItem, typed: string): string[][] {
  const from = (i: number, at: number): string[][] => {
    if (i === item.letters.length) return at === typed.length ? [[]] : [];
    return readingsOf(item.letters[i])
      .filter((r) => typed.startsWith(r, at))
      .flatMap((r) => from(i + 1, at + r.length).map((rest) => [r, ...rest]));
  };
  return from(0, 0);
}

export interface SplitReading {
  right: boolean;
  /** Where the hyphens split the word, as in SplitWord.breaks. */
  picked: number[];
  /** Every hyphen falls beside a letter (or through a doubled one). One inside a letter and its vowel (`mavd-il`) can't be shown on the Hebrew. */
  whole: boolean;
  /** What's off about the split, in reading order. */
  notes: SplitNote[];
  /** What was typed for each of the word's letters. */
  ways: string[];
}

/** How a doubled letter is typed on its own (`m` for מַּ), or undefined for one that isn't doubled. */
const doubledLetter = (part: SplitPart): string | undefined => (part.dagesh?.doubles ? part.dagesh.halves[0].translit : undefined);

/** Where each letter starts in the answer, when they're typed as `ways`. */
const startsOf = (ways: string[]): number[] => ways.map((_, i) => ways.slice(0, i).join('').length);

/** Where each hyphen is in the answer without them. */
const hyphensIn = (syllables: string[]): number[] => startsOf(syllables).slice(1);

/** Where a hyphen `at` characters in falls among the letters typed as `ways`: beside one, or through one typed twice. Null inside a letter and its vowel. */
function placeHyphen({ parts, breaks }: Pick<SplitWord, 'parts' | 'breaks'>, ways: string[], at: number): number | null {
  const starts = startsOf(ways);
  const inside = parts.findIndex((part, i) => {
    const once = part.dagesh?.halves[0].translit;
    return once !== undefined && ways[i].startsWith(once + once) && at === starts[i] + once.length;
  });
  if (inside >= 0) return through(inside);
  // A silent letter is typed as nothing, so a hyphen can be on either side of it: the right side, when one of them is.
  const beside = starts.flatMap((start, i) => (i > 0 && start === at ? [i] : []));
  return beside.find((i) => breaks.includes(i)) ?? beside.at(-1) ?? null;
}

/** Where the hyphens fall when the letters are typed as `ways`. */
function splitAt(word: SplitWord, syllables: string[], ways: string[]): SplitReading {
  const places = hyphensIn(syllables).map((at) => placeHyphen(word, ways, at));
  const picked = places.filter((p) => p !== null);
  const whole = picked.length === places.length;
  const { mark, notes } = markSplit(word, picked);
  return { right: whole && mark === 'right', picked, whole, notes, ways };
}

/** How an answer whose sounds are right splits the word; null when they aren't right. */
export function readSplit(item: WordItem, word: SplitWord, answer: string): SplitReading | null {
  const syllables = typedSyllables(answer);
  const splits = waysToRead(item, syllables.join('')).map((ways) => splitAt(word, syllables, ways));
  // Letters that can be typed more than one way can line up more than one way too: the one that fits best.
  return splits.sort((a, b) => Number(b.right) - Number(a.right) || Number(b.whole) - Number(a.whole) || a.notes.length - b.notes.length)[0] ?? null;
}

/** Read right, but in one piece (`bereshit`): the hyphens were missed, not the Hebrew. A word of one syllable has none to type. */
export const isUnsplit = (item: WordItem, word: SplitWord, answer: string): boolean =>
  word.breaks.length > 0 && typedSyllables(answer).length === 1 && isRight(item, withoutHyphens(answer));

/**
 * Whether an answer in Full Sight Reading is split with hyphens, which it doesn't
 * have to be. One that is has to have them all in the right places, so it's read
 * like Sight Reading Syllables' (readSplit), and one that isn't is read whole
 * (readWhole). The divine name has no syllables to split (`word` is null).
 */
export const isSplitUp = (word: SplitWord | null, answer: string): boolean => word !== null && typedSyllables(answer).length > 1;

/** Some of a word, split into syllables: הַמ|מְ `ham-me`. */
export interface Span {
  /** In Hebrew, by syllable. None when it's as typed, with a hyphen where the Hebrew can't be split (`ham-a`). */
  forms?: string[];
  translit: string;
}

const spanOf = (syllables: Pick<Syllable, 'form' | 'translit'>[]): Span => ({ forms: syllables.map((s) => s.form), translit: syllables.map((s) => s.translit).join('-') });

/** A letter with a dagesh added: ר → רּ. */
const withDagesh = (form: string) => nfc(form + DAGESH);

/**
 * A letter with no dagesh typed twice (`bar-ra` for the ר of בָּרָא) split in
 * two, as Syllable Splitting draws a split letter: once with no vowel, closing
 * a syllable, and again with it, each with the dagesh that would double it.
 * Anything else as it is.
 */
function asTypedTwice(part: SplitPart, way: string): SplitPart {
  const once = way.slice(0, way.length - part.translit.length);
  if (part.dagesh || !once || way !== once + part.translit || !part.translit.startsWith(once)) return part;
  const halves: [SplitPart, SplitPart] = [
    { form: withDagesh(withoutVowel(part.form)), translit: once, role: 'closing' },
    { form: withDagesh(part.form), translit: part.translit, role: part.role },
  ];
  return { ...part, dagesh: { doubles: false, name: '', halves } };
}

/** The word's syllables from `first` to `last`, as typed: `ways` is what was typed for each letter, and `syllables` the answer's own. */
export function typedSpan(shown: SplitWord, ways: string[], syllables: string[], first = 0, last = Infinity): Span {
  // A letter typed twice is shown twice, whether or not it has a dagesh that doubles it.
  const word = { ...shown, parts: shown.parts.map((part, i) => asTypedTwice(part, ways[i])) };
  const inside = new Set(syllablesIn(word).slice(first, last + 1).flatMap((s) => s.parts));
  const starts = startsOf(ways);
  // Its letters. A doubled one at the edge is half in: that half, if it was typed twice, or all of it with the syllable it starts.
  const pieces = word.parts.flatMap((part, i) => {
    const all = { part, at: i, from: starts[i], way: ways[i] };
    const once = doubledLetter(part);
    if (once === undefined) return inside.has(part) ? [all] : [];
    const [closes, begins] = part.dagesh!.halves.map((h) => inside.has(h));
    if (closes && begins) return [all];
    if (!ways[i].startsWith(once + once)) return begins ? [all] : [];
    if (begins) return [{ part: part.dagesh!.halves[1], at: i, from: starts[i] + once.length, way: ways[i].slice(once.length) }];
    return closes ? [{ part: part.dagesh!.halves[0], at: i, from: starts[i], way: once }] : [];
  });
  const from = pieces[0].from;
  const typed = pieces.map((p) => p.way).join('');
  const cuts = hyphensIn(syllables).map((at) => at - from).filter((at) => at > 0 && at < typed.length);
  const some: SplitWord = { ...word, parts: pieces.map((p) => p.part), breaks: word.breaks.map((b) => b - pieces[0].at) };
  const places = cuts.map((at) => placeHyphen(some, pieces.map((p) => p.way), at));
  const translit = [0, ...cuts].map((at, i) => typed.slice(at, cuts[i])).join('-');
  return places.includes(null) ? { translit } : { forms: syllablesIn(some, places as number[]).map((s) => s.form), translit };
}

/** Why one letter of an answer is off, by what the answer read it as. */
export type Miss = {
  /** Which of the word's letters. */
  at: number;
} & (
  | {
      /** Its Sheva read as the other kind: a silent one said (`ma-ve-dil`), or a vocal one left out (`bre-shit`). */
      kind: 'sheva';
      /** Whether that Sheva is vocal. */
      vocal: boolean;
      /** The syllables it's in, as they split, and as they'd split if the Sheva were what the answer read it as. */
      right: Span;
      typed: Span;
    }
  | {
      /** Doubled, but kept in one syllable (`ha-ma-yim`), or not doubled, but typed twice (`mav-ddil`). */
      kind: 'doubled';
      doubles: boolean;
      /** The syllable it starts and the one before it, as they split and as typed. */
      right: Span;
      typed: Span;
    }
  /** Read as its look-alike, which has a hint telling the two apart. */
  | { kind: 'look-alike'; mixUp: MixUp }
  /** Its vowel right, but the letter read as another: every letter that's typed that way. */
  | { kind: 'letter'; letter: WordLetter; typed: string; readAs: WordLetter[] }
  /** The letter right, but its vowel read as another, or left out (''). For a vowel letter (וֹ), which is the vowel, `part` has no `vowel`. */
  | { kind: 'vowel'; part: PointedPart; typed: string }
  /** Anything else. */
  | { kind: 'other' }
);

/** What's off about an answer's sounds, letter by letter. */
export interface Misses {
  misses: Miss[];
  /** Nearly right: only Shevas read as the other kind and letters doubled that aren't, or only one letter read as its look-alike, or only one vowel. */
  near: boolean;
}

/** The ways a letter is typed without its vowel: twice, too, for one that could be taken as doubled. */
const bareReadings = (part: PointedPart): string[] => readingsOf(part.letter).flatMap((r) => (r === '' ? [r] : [r, r + r]));

/** A Sheva read as the other kind, with the syllables around it both ways. */
function shevaMiss(item: WordItem, word: SplitWord, at: number): Miss {
  const part = word.parts[at];
  const vocal = part.sheva!.said !== 'silent';
  const once = item.pointed!.parts[at].letter.translit;
  const syllables = syllablesIn(word);
  const own = part.dagesh?.doubles ? part.dagesh.halves[1] : part;
  const k = syllables.findIndex((s) => s.parts.includes(own));
  const join = (parts: SplitPart[]) => ({ form: parts.map((p) => p.form).join(''), translit: parts.map((p) => p.translit).join('') });
  const as = (translit: string): SplitPart => ({ ...part, translit });
  if (!vocal) {
    const { parts } = syllables[k];
    const i = parts.indexOf(own);
    return { at, kind: 'sheva', vocal, right: spanOf([syllables[k]]), typed: spanOf([join(parts.slice(0, i)), join([as(`${once}e`), ...parts.slice(i + 1)])]) };
  }
  // Without its vowel it can't start a syllable: it closes the one before it, or at the start of the word it runs into the next.
  if (k === 0) return { at, kind: 'sheva', vocal, right: spanOf(syllables.slice(0, 2)), typed: spanOf([join([as(once), ...(syllables[1]?.parts ?? [])])]) };
  const before = syllables[k - 1].parts.filter((p) => p !== part.dagesh?.halves[0]);
  return { at, kind: 'sheva', vocal, right: spanOf(syllables.slice(k - 1, k + 1)), typed: spanOf([join([...before, as(once)])]) };
}

/** A doubled letter kept in one syllable, or one that isn't doubled typed twice. */
function doubledMiss(word: SplitWord, at: number, ways: string[], syllables: string[]): Miss {
  const part = word.parts[at];
  const doubles = !!part.dagesh?.doubles;
  const own = doubles ? part.dagesh!.halves[1] : part;
  const k = syllablesIn(word).findIndex((s) => s.parts.includes(own));
  const first = Math.max(0, k - 1);
  return { at, kind: 'doubled', doubles, right: spanOf(syllablesIn(word).slice(first, k + 1)), typed: typedSpan(word, ways, syllables, first, k) };
}

/**
 * What was typed for each letter, when all the answer's sounds got wrong is
 * Shevas read as the other kind and letters typed twice that aren't doubled.
 */
function onlyShevasAndDoubles(item: WordItem, word: SplitWord, typed: string): string[] | null {
  const either: WordItem = {
    ...item,
    letters: item.letters.map((l, i) => {
      const part = item.pointed!.parts[i];
      const bare = bareReadings(part);
      const flipped = word.parts[i].sheva ? [...bare, ...bare.map((r) => `${r}e`)] : [];
      return { ...l, also: [...readingsOf(l), ...flipped, ...typedTwice(word, part, i)] };
    }),
  };
  const off = (ways: string[]) => ways.filter((r, i) => !readingsOf(item.letters[i]).includes(r)).length;
  return waysToRead(either, typed).sort((a, b) => off(a) - off(b))[0] ?? null;
}

/** The ways a letter that isn't doubled is typed as if it were (`ddi` for the דּ of מַבְדִּיל). Not a vowel, or a letter that can be left out. */
const typedTwice = (word: SplitWord, part: PointedPart, i: number): string[] =>
  word.parts[i].dagesh?.doubles || /^[aeiou']?$/.test(part.letter.translit) ? [] : part.sounds.map((s) => part.letter.translit.repeat(2) + s);

/** What was typed for a letter, as its consonant and vowel. A doubled letter with one half read as another (`ham-la-yim`) is that other. */
function soundsOf(typed: string, part: PointedPart, once?: string): { consonant: string; vowel: string } {
  if (isVavVowel(part)) return { consonant: typed, vowel: '' };
  const [, consonant, vowel] = /^(.*?)([aeiou]?)$/.exec(typed)!;
  if (once !== undefined && consonant !== once + once && consonant.length > once.length) {
    if (consonant.startsWith(once)) return { consonant: consonant.slice(once.length), vowel };
    if (consonant.endsWith(once)) return { consonant: consonant.slice(0, -once.length), vowel };
  }
  return { consonant, vowel };
}

/** What a letter that was read as `typed` was read as. */
function missOf(item: WordItem, word: SplitWord, at: number, ways: string[], syllables: string[], letters: WordLetter[], lookAlikes: string[][]): Miss {
  const typed = ways[at];
  const part = item.pointed!.parts[at];
  const bare = bareReadings(part);
  const said = word.parts[at].sheva?.said;
  if (said && (said === 'silent' ? bare.some((r) => typed === `${r}e`) : bare.includes(typed))) return shevaMiss(item, word, at);
  if (typedTwice(word, part, at).includes(typed)) return doubledMiss(word, at, ways, syllables);
  const { consonant, vowel } = soundsOf(typed, part, doubledLetter(word.parts[at]));
  if (part.vowel && !part.furtive && typed !== '' && bare.includes(consonant) && !part.sounds.includes(vowel)) return { at, kind: 'vowel', part, typed: vowel };
  if (consonant !== '' && part.sounds.includes(vowel)) {
    const own = nfc(part.letter.letter);
    // A final form is only ever the word's last letter.
    const last = at === item.letters.length - 1;
    const readAs = letters.filter((l) => nfc(l.letter) !== own && readingsOf(l).includes(consonant) && !readingsOf(l).some((r) => readingsOf(part.letter).includes(r)) && (last || !FINAL_LETTERS.has(l.letter)));
    const similar = readAs.find((l) => lookAlikes.some((g) => [own, nfc(l.letter)].every((x) => g.map(nfc).includes(x))));
    if (similar) return { at, kind: 'look-alike', mixUp: { letter: part.letter, readAs: similar } };
    if (readAs.length > 0) return { at, kind: 'letter', letter: part.letter, typed: consonant, readAs };
  }
  if (isVavVowel(part) && /^[aeiou]?$/.test(typed)) return { at, kind: 'vowel', part, typed };
  return { at, kind: 'other' };
}

/**
 * What was typed for each letter, with no consonant left on a וֹ or וּ: it goes
 * with the letter before. So `yam` for יּוֹם is a Yod and an `a`, not a Yod left
 * out and `ya`, which readLetters takes as just as close.
 */
function consonantsFirst(ways: string[], parts: PointedPart[]): string[] {
  const settled = [...ways];
  parts.forEach((part, i) => {
    const [, consonant, vowel] = /^(.*?)([aeiou]?)$/.exec(settled[i])!;
    if (i === 0 || !isVavVowel(part) || consonant === '') return;
    settled[i - 1] += consonant;
    settled[i] = vowel;
  });
  return settled;
}

/**
 * The answer lined up with the word's letters, as readLetters does it. With as
 * many syllables as the word has, each is lined up with its own letters only, so
 * `ash-er` for אַשְׁרֵי is off in `er` alone.
 */
function lineUp(item: WordItem, word: SplitWord, typed: string[], letters: WordLetter[]): LetterReading[] {
  const syllables = syllablesIn(word);
  const pointed = item.pointed!.parts;
  const lined = (ways: string[]) => item.letters.map((letter, i) => ({ letter, typed: ways[i], right: readingsOf(letter).includes(ways[i]) }));
  if (typed.length !== syllables.length) return lined(consonantsFirst(readLetters(item, typed.join(''), letters).map((r) => r.typed), pointed));
  const ways = word.parts.map(() => '');
  syllables.forEach((s, k) => {
    // Its letters, by where each is in the word. Half of a doubled letter is typed once.
    const own = s.parts.map((part) => {
      const at = word.parts.findIndex((p) => p === part || p.dagesh?.halves.includes(part));
      const once = doubledLetter(word.parts[at]);
      if (once === undefined) return { at, letter: item.letters[at] };
      if (part === word.parts[at].dagesh!.halves[0]) return { at, letter: item.pointed!.parts[at].letter };
      return { at, letter: { ...item.letters[at], also: item.letters[at].also?.filter((r) => !r.startsWith(once + once)) } };
    });
    const readings = readLetters({ ...item, letters: own.map((o) => o.letter) }, typed[k], letters);
    consonantsFirst(readings.map((r) => r.typed), own.map((o) => pointed[o.at])).forEach((way, i) => (ways[own[i].at] += way));
  });
  return lined(ways);
}

/**
 * What's off about an answer whose sounds aren't right, letter by letter. When
 * one kind of slip explains all of it, that's what it was; otherwise each letter
 * is taken as readLetters lines it up with the answer. `letters` are the ones an
 * answer can read a letter as.
 */
export function findMisses(item: WordItem, word: SplitWord, answer: string, letters: WordLetter[], lookAlikes: string[][]): Misses {
  const { misses, near } = findMisread(item, word, answer, letters, lookAlikes);
  const syllables = typedSyllables(answer);
  if (misses.length === 0 || syllables.length !== syllablesIn(word).length) return { misses, near };
  // A doubled letter typed only where it starts its syllable (`va-ya-mer` for וַיֹּאמֶר) leaves the one before it off as well.
  const ways = lineUp(item, word, syllables, letters).map((r) => r.typed);
  const once = word.parts.flatMap((part, at) => {
    const letter = doubledLetter(part);
    const typedOnce = letter !== undefined && ways[at].startsWith(letter) && /^[aeiou]?$/.test(ways[at].slice(letter.length));
    return typedOnce ? [doubledMiss(word, at, ways, syllables)] : [];
  });
  return { misses: [...misses, ...once].sort((a, b) => a.at - b.at), near };
}

/**
 * Whether an answer is the word's letters without its vowels (isLettersOnly): the
 * task misread, not the word. Not one that only takes vocal Shevas for silent, in
 * a word whose other vowels are letters: `ur-du` for וּרְדוּ is a miss like any other.
 */
export function isVowelless(item: WordItem, word: SplitWord, answer: string): boolean {
  const typed = withoutHyphens(answer);
  return isLettersOnly(item, typed) && !onlyShevasAndDoubles(item, word, typed);
}

/** What's off about each letter's sound, for findMisses. */
function findMisread(item: WordItem, word: SplitWord, answer: string, letters: WordLetter[], lookAlikes: string[][]): Misses {
  const typed = withoutHyphens(answer);
  if (isRight(item, typed)) return { misses: [], near: true };
  const syllables = typedSyllables(answer);
  // A letter that's silent here (the Yod of רֵי, but not וֹ or וּ) isn't what was misread: what's typed there belongs to the letter before it.
  const silent = (at: number) => (word.parts[at].role === 'vowel-letter' && !isVavVowel(item.pointed!.parts[at])) || word.parts[at].role === 'silent';
  const each = (ways: string[]): Miss[] => {
    const off = ways.flatMap((way, at) => (readingsOf(item.letters[at]).includes(way) ? [] : [at]));
    const said = off.filter((at) => !silent(at));
    return (said.length > 0 ? said : off).map((at) => missOf(item, word, at, ways, syllables, letters, lookAlikes));
  };
  const ways = onlyShevasAndDoubles(item, word, typed);
  if (ways) return { misses: each(ways), near: true };
  const readings = lineUp(item, word, syllables, letters);
  const mixUp = findPointedMixUp(item, typed, letters, lookAlikes);
  const mixedUp = mixUp && mixUpReading(item, readings, mixUp);
  if (mixUp && mixedUp) return { misses: [{ at: readings.indexOf(mixedUp), kind: 'look-alike', mixUp }], near: true };
  const slip = findVowelSlip(item, typed, letters);
  if (slip) return { misses: [{ at: slip.index, kind: 'vowel', part: slip.part, typed: slip.typed }], near: true };
  return { misses: each(readings.map((r) => r.typed)), near: !!mixUp };
}

/** The doubled letters an answer kept in one syllable, when its sounds are right. The rest of `split.notes` is about where other syllables start. */
export const findUndoubled = (word: SplitWord, split: SplitReading, answer: string): Miss[] =>
  split.notes.flatMap(({ kind, at }) => (kind === 'beside-doubled' || kind === 'missing-doubled' ? [doubledMiss(word, at, split.ways, typedSyllables(answer))] : []));

/** Which of the word's syllables have a letter that's off. */
export function syllablesOff(word: SplitWord, misses: Miss[]): boolean[] {
  const off = new Set(misses.map(({ at }) => word.parts[at].dagesh?.doubles ? word.parts[at].dagesh!.halves[1] : word.parts[at]));
  return syllablesIn(word).map((s) => s.parts.some((p) => off.has(p)));
}

/**
 * Each of the word's syllables against what was typed for it: null when it's
 * right, otherwise what was typed. Null altogether when the answer doesn't have
 * as many syllables as the word, as there's no saying which was typed for which.
 */
export function markSyllables(item: WordItem, word: SplitWord, answer: string): (string | null)[] | null {
  const typed = typedSyllables(answer);
  const syllables = syllablesIn(word);
  if (typed.length !== syllables.length) return null;
  // The word's own letters, by part, for every way each can be typed. Half of a doubled letter is typed once.
  const waysOf = new Map<SplitPart, string[]>();
  word.parts.forEach((part, i) => {
    const ways = readingsOf(item.letters[i]);
    const once = doubledLetter(part);
    if (once === undefined) return waysOf.set(part, ways);
    waysOf.set(part.dagesh!.halves[0], [once]);
    waysOf.set(part.dagesh!.halves[1], ways.filter((r) => !r.startsWith(once + once)));
  });
  return syllables.map((s, i) => {
    const ways = s.parts.reduce<string[]>((all, p) => all.flatMap((a) => waysOf.get(p)!.map((r) => a + r)), ['']);
    return ways.includes(typed[i]) ? null : typed[i];
  });
}

/** How an answer read a whole word (Full Sight Reading), when its sounds are right. */
export interface WholeReading {
  /** Its sounds are right, and every doubled letter is typed twice. */
  right: boolean;
  /** What was typed for each of the word's letters. */
  ways: string[];
  /** Each doubled letter typed only once (`hamayim` for הַמַּיִם). */
  misses: Miss[];
}

/**
 * How an answer reads a whole word, typed with no hyphens (isSplitUp is for one
 * with them), as Full Sight Reading asks it: null when its sounds aren't right. Every mark is on the page by now, so a doubled letter is typed twice
 * (`hammayim`), as the syllable practices have it; typed once, it's a near miss
 * with that letter's card. A two-letter spelling isn't written twice (שּׁ `sh`:
 * docs/TRANSLITERATION.md), so either is right for it. `word` is null for the
 * divine name, which isn't read by its letters.
 */
export function readWhole(item: WordItem, word: SplitWord | null, answer: string): WholeReading | null {
  const typed = withoutHyphens(answer);
  if (!word) return isRight(item, typed) ? { right: true, ways: [typed], misses: [] } : null;
  const once = (ways: string[]) =>
    word.parts.flatMap((part, at) => {
      const letter = doubledLetter(part);
      return letter?.length === 1 && !ways[at].startsWith(letter + letter) ? [at] : [];
    });
  // Letters that can be typed more than one way can line up more than one way too: the one with the fewest typed once.
  const ways = waysToRead(item, typed).sort((a, b) => once(a).length - once(b).length)[0];
  if (!ways) return null;
  const misses = once(ways).map((at) => doubledMiss(word, at, ways, [typed]));
  return { right: misses.length === 0, ways, misses };
}
