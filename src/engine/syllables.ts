// Splitting a word into syllables (the Syllables lessons' "## Syllable Split").
//
// A word is shown as its letters, each with its vowel, with a gap between each
// two; tapping a gap splits the word there. The rules the lessons teach:
// - every syllable starts with one letter and has one vowel, so a new syllable
//   starts at each letter with a vowel of its own (רֶ in הָאָרֶץ), or with a
//   Holam vav or Shuruk after it for its vowel (the א of הָאוֹר);
// - a letter with no vowel goes with the syllable before it. Either it closes
//   it (the ץ of רֶץ), or it's part of the vowel before it: a vowel letter (וֹ,
//   the Yod of ִי, a final ה) or a silent Alef (בָּרָא).
// A syllable that ends in a vowel is open (בָּ); one that ends in a letter with
// no vowel that's said is closed (רֶץ).
//
// A furtive Patah (רָקִיעַ `ra-kia`) isn't its letter's vowel: it slips in before it,
// as a second vowel sound in the same syllable, and the letter closes that one.
//
// A Sheva is a vowel when it's said (vocal: בְּ starts בְּרֵאשִׁית `be-re-shit`) and
// none when it isn't (silent: the ב of מַבְדִּיל closes `mav-dil`), as the word
// bank says (src/data/vowelWords.ts).
//
// A letter a dagesh doubles (the מ of הַמַּיִם) is read twice: once closing the
// syllable before it, and once starting its own (`ham-ma-yim`). So the split goes
// through it. Where a split goes is a number: `i` is before parts[i], and
// `through(i)`, halfway to the next, is through parts[i] itself.
//
// The word comes read the way Sight Reading Vowels reads it
// (src/engine/pointedWords.ts): its letters each with their vowel, and how each
// is typed. A Shuruk at the start of a word (וּ "and") is a syllable of its own,
// the one syllable that starts with a vowel.

import { DAGESH, nfc, stripPoints } from './hebrew';
import { shuffle } from './srs';
import type { WordItem } from './words';

/**
 * What a letter does in its syllable. 'vowel': it has a vowel that's said, so
 * it starts a syllable. 'vowel-letter': it's part of the vowel before it (וֹ,
 * the Yod of ִי, a final ה). 'silent': an Alef with no vowel. 'closing': a
 * letter with no vowel that's said, which closes the syllable before it.
 */
export type SplitRole = 'vowel' | 'vowel-letter' | 'silent' | 'closing';

export interface SplitPart {
  /** The letter with its vowel, as shown (בָּ). */
  form: string;
  /** How it's typed (`ba`); '' for a silent letter. */
  translit: string;
  role: SplitRole;
  /** A Sheva under it: said ('vocal', so its letter starts a syllable) or not ('silent', so it closes one). And its letter's name, for the feedback. */
  sheva?: { said: 'vocal' | 'silent'; name: string };
  /** A letter with a dagesh, which can be split in two whether or not it should be: what the dagesh does, and the letter's two halves. */
  dagesh?: { doubles: boolean; name: string; halves: [SplitPart, SplitPart] };
  /** It has a furtive Patah, said before it (the עַ of רָקִיעַ `ra-kia`): a vowel mark, but not the vowel of a syllable, so its letter closes the one before. */
  furtive?: true;
}

export interface SplitWord {
  /** NFC, as shown. */
  word: string;
  /** The whole word's transliteration. */
  translit: string;
  gloss?: string;
  /** Its letters in reading order, each with its vowel. */
  parts: SplitPart[];
  /** Where it splits: index i means a new syllable starts at parts[i], and through(i) that one starts halfway through it. Ascending, never 0. */
  breaks: number[];
}

export interface Syllable {
  parts: SplitPart[];
  form: string;
  translit: string;
  /** Ends in a letter with no vowel (רֶץ), rather than in a vowel (בָּ). */
  closed: boolean;
}

/** The split through parts[at], between the two halves of a doubled letter. */
export const through = (at: number) => at + 0.5;

/** The letters a dagesh gives their hard sound, doubled or not: half of פּ is still פּ. */
const HARDENED = new Set(['ב', 'כ', 'פ']);

/** Vav as a vowel: Holam vav and Shuruk, as Sight Reading Vowels writes them. */
const VAV_VOWELS = new Set([nfc('וֹ'), nfc('וּ')]);

/** What each letter of a word read with its vowels does in its syllable, and where the word splits. */
export function splitWord(item: WordItem): SplitWord {
  const parts = item.pointed?.parts;
  if (!parts || item.pointed?.divine) throw new Error(`Word ${item.word} isn't read letter by letter with its vowels, so it can't be split`);
  const split: SplitPart[] = parts.map((p, i) => {
    const form = item.letters[i].letter;
    const single = item.letters[i].translit;
    const bare = stripPoints(p.letter.letter);
    let role: SplitRole;
    const vavVowel = (j: number) => j < parts.length && VAV_VOWELS.has(nfc(parts[j].letter.letter));
    if (vavVowel(i)) role = i === 0 ? 'vowel' : 'vowel-letter';
    // A letter before Holam vav or Shuruk has that for its vowel (טוֹב, the א of הָאוֹר).
    else if ((p.vowel && !p.furtive) || vavVowel(i + 1)) role = 'vowel';
    else if (bare === 'א') role = 'silent';
    else if ((bare === 'י' || bare === 'ה') && single === '') role = 'vowel-letter';
    else role = 'closing';
    const sheva = p.sheva ? { sheva: { said: p.sheva, name: p.letter.name } } : {};
    const furtive = p.furtive ? { furtive: true as const } : {};
    if (!p.dagesh) return { form, translit: single, role, ...sheva, ...furtive };
    // Written twice when it's doubled (`mma`), except a two-letter spelling (שּׁ `sh`): docs/TRANSLITERATION.md.
    const doubles = p.dagesh === 'doubles';
    const translit = doubles && p.letter.translit.length === 1 ? p.letter.translit + single : single;
    const undotted = (s: string) => (HARDENED.has(bare) ? nfc(s) : nfc(s.normalize('NFD').replace(DAGESH, '')));
    const halves: [SplitPart, SplitPart] = [
      { form: undotted(p.vowel ? form.normalize('NFD').replace(p.vowel.sign, '') : form), translit: p.letter.translit, role: 'closing' },
      { form: undotted(form), translit: single, role, ...sheva },
    ];
    return { form, translit, role, ...sheva, dagesh: { doubles, name: p.letter.name, halves } };
  });
  if (split[0]?.role !== 'vowel') throw new Error(`Word ${item.word}: its first letter has no vowel, so its first syllable has none`);
  const breaks = split.flatMap((p, i) => (i > 0 && p.role === 'vowel' ? [p.dagesh?.doubles ? through(i) : i] : []));
  return { word: item.word, translit: split.map((p) => p.translit).join(''), gloss: item.gloss, parts: split, breaks };
}

/** A word's syllables, split at `breaks` (the right ones by default). */
export function syllablesIn(word: SplitWord, breaks: number[] = word.breaks): Syllable[] {
  const at = new Set(breaks);
  const syllables: SplitPart[][] = [[]];
  word.parts.forEach((part, i) => {
    if (i > 0 && at.has(i)) syllables.push([]);
    if (part.dagesh && at.has(through(i))) {
      syllables.at(-1)!.push(part.dagesh.halves[0]);
      syllables.push([part.dagesh.halves[1]]);
    } else syllables.at(-1)!.push(part);
  });
  return syllables.map((parts) => ({
    parts,
    form: parts.map((p) => p.form).join(''),
    translit: parts.map((p) => p.translit).join(''),
    closed: parts.at(-1)!.role === 'closing',
  }));
}

/**
 * The letter of a syllable with a Sheva under it, and whether that Sheva is said
 * as the word is split here: a vocal one gives its letter a syllable of its own.
 */
export function shevaIn(syllable: Syllable): { part: SplitPart; vocal: boolean } | undefined {
  const part = syllable.parts.find((p) => p.sheva);
  return part && { part, vocal: part.role === 'vowel' };
}

/** Everywhere a word can be split, right or not, in reading order: before each letter and, with `letters`, through each one with a dagesh. */
export const splitPlaces = (word: SplitWord, letters: boolean): number[] =>
  word.parts.flatMap((p, i) => [...(i > 0 ? [i] : []), ...(letters && p.dagesh ? [through(i)] : [])]);

/** Whether any of a practice's words has a doubled letter, so its letters with a dagesh can be split too. */
export const hasDoubled = (words: SplitWord[]) => words.some((w) => w.parts.some((p) => p.dagesh?.doubles));

/** How a word reads with a dash between its syllables: `ha-'a-rets`. */
export const splitTranslit = (word: SplitWord, breaks?: number[]) =>
  syllablesIn(word, breaks)
    .map((s) => s.translit)
    .join('-');

/** How a split fits: right, one split off (a near miss), or further off. */
export type SplitMark = 'right' | 'close' | 'miss';

/**
 * Something a split got wrong, to teach: 'missing', no split before a letter
 * with a vowel of its own; 'extra', a split before one with none. For a letter with
 * a dagesh: 'missing-doubled', a doubled letter left whole; 'beside-doubled', one
 * split beside, not through; 'extra-single', one split that only starts the word;
 * 'extra-after-sheva', one split whose dagesh follows a silent Sheva, so it doesn't double.
 */
export interface SplitNote {
  kind: 'missing' | 'extra' | 'missing-doubled' | 'beside-doubled' | 'extra-single' | 'extra-after-sheva';
  /** Which letter it's about: the split goes (or doesn't) before parts[at], or through it. */
  at: number;
  part: SplitPart;
}

export interface SplitResult {
  mark: SplitMark;
  /** In reading order. */
  notes: SplitNote[];
}

/**
 * How `picked` splits `word`, against the right splits. Close when it's one
 * split off: one missing, one too many, or one a letter away from where it goes.
 */
export function markSplit(word: SplitWord, picked: number[]): SplitResult {
  const chosen = new Set(picked);
  const right = new Set(word.breaks);
  const missing = word.breaks.filter((b) => !chosen.has(b));
  const extra = [...chosen].filter((b) => !right.has(b));
  if (missing.length + extra.length === 0) return { mark: 'right', notes: [] };
  const notes = word.parts.flatMap((part, at): SplitNote[] => {
    const said: SplitNote['kind'][] = [];
    if (part.dagesh?.doubles) {
      // One note for the letter, whichever side of it was split and whether or not it was split too.
      const left = missing.includes(through(at));
      if (extra.includes(at) || (left && extra.includes(at + 1))) said.push('beside-doubled');
      else if (left) said.push('missing-doubled');
    } else {
      if (missing.includes(at)) said.push('missing');
      if (extra.includes(at)) said.push('extra');
      if (extra.includes(through(at))) said.push(at === 0 ? 'extra-single' : 'extra-after-sheva');
    }
    return said.map((kind) => ({ kind, at, part }));
  });
  const moved = missing.length === 1 && extra.length === 1 && Math.abs(missing[0] - extra[0]) <= 1;
  return { mark: missing.length + extra.length === 1 || moved ? 'close' : 'miss', notes };
}

/** A "Doubled or Not" question: a word with one of its letters that have a dagesh picked out. */
export interface DoubledQuestion {
  word: SplitWord;
  /** The letter: word.parts[at]. */
  at: number;
}

/**
 * The question a word asks: whether the dagesh in `letter` doubles it. A word with
 * one dagesh needs no `letter`. The lessons teach two cases, a dagesh right after a
 * vowel and one that starts the word; one after a silent Sheva, which Silent Sheva
 * teaches, isn't asked.
 */
export function doubledQuestion(word: SplitWord, letter?: string): DoubledQuestion {
  const dotted = word.parts.flatMap((p, i) => (p.dagesh && (!letter || stripPoints(p.form) === stripPoints(letter)) ? [i] : []));
  if (dotted.length !== 1) {
    throw new Error(`Word ${word.word}: ${dotted.length === 0 ? 'no' : 'more than one'} letter with a dagesh${letter ? ` that's ${letter}` : ''} to ask about; write it as "word: letter"`);
  }
  const [at] = dotted;
  if (at > 0 && !word.parts[at].dagesh!.doubles) throw new Error(`Word ${word.word}: the dagesh in ${word.parts[at].form} neither follows a vowel nor starts the word`);
  return { word, at };
}

export const isDoubled = ({ word, at }: DoubledQuestion) => word.parts[at].dagesh!.doubles;

/** Whether a letter's dagesh gives it its hard sound (בּ כּ פּ), as well as whatever else it does. */
export const isHardened = (part: SplitPart) => HARDENED.has(stripPoints(part.form));

/**
 * Whether a split looks like the task wasn't understood rather than the word:
 * nothing split at all in a word of more than one syllable, before the learner
 * has split anything in the practice. They get a note on how to split, and
 * another try.
 */
export const isUntouched = (word: SplitWord, picked: number[], everSplit: boolean) => !everSplit && picked.length === 0 && word.breaks.length > 0;

/**
 * Why a Sheva is vocal or silent, by where it sits (Silent Sheva's page 2). Vocal,
 * as its letter starts a syllable: 'start' of the word, under a 'doubled' letter,
 * or the 'second' of two in a row. Silent, as its letter closes one: after a
 * 'short' vowel, at the 'end' of the word, or the 'first' of two in a row. After a
 * 'long' vowel it's vocal by the rules, but often not said, or silent when that
 * vowel has the stress (לָיְלָה), so the practice leaves it out.
 */
export type ShevaReason = 'start' | 'doubled' | 'second' | 'short' | 'end' | 'first' | 'long';

/** The vowels after which a Sheva is silent: Patah, Seggol, Hirik, Kubbuts, when no vowel letter follows them. */
const SHORT_VOWELS = /[\u05B4\u05B6\u05B7\u05BB\u05C7]/;

export function shevaReason(word: SplitWord, at: number): ShevaReason {
  const { parts } = word;
  const part = parts[at];
  if (!part?.sheva) throw new Error(`Word ${word.word}: no Sheva under its letter ${at + 1}`);
  const last = parts.length - 1;
  if (at === 0) return 'start';
  if (part.dagesh?.doubles) return 'doubled';
  if (at === last) return 'end';
  if (parts[at - 1].sheva?.said === 'silent') return 'second';
  if (parts[at + 1].sheva && at + 1 < last) return 'first';
  const before = parts[at - 1];
  return before.role === 'vowel' && SHORT_VOWELS.test(before.form) ? 'short' : 'long';
}

/** Whether a Sheva of this reason is said. */
export const VOCAL_REASONS: ReadonlySet<ShevaReason> = new Set(['start', 'doubled', 'second']);

/** A "Vocal or Silent" question: a word with one of its letters that have a Sheva picked out. */
export interface ShevaQuestion {
  word: SplitWord;
  /** The letter: word.parts[at]. */
  at: number;
  reason: ShevaReason;
}

/**
 * The question a word asks: whether the Sheva under `letter` is said. A word with
 * one Sheva needs no `letter`. It has to be one the rules settle, and that the
 * word bank says the same about: not after a long vowel.
 */
export function shevaQuestion(word: SplitWord, letter?: string): ShevaQuestion {
  const marked = word.parts.flatMap((p, i) => (p.sheva && (!letter || stripPoints(p.form) === stripPoints(letter)) ? [i] : []));
  if (marked.length !== 1) {
    throw new Error(`Word ${word.word}: ${marked.length === 0 ? 'no' : 'more than one'} letter with a Sheva${letter ? ` that's ${letter}` : ''} to ask about; write it as "word: letter"`);
  }
  const [at] = marked;
  const reason = shevaReason(word, at);
  const sheva = word.parts[at].sheva!.said;
  if (reason === 'long') throw new Error(`Word ${word.word}: the Sheva under ${word.parts[at].form} comes after a long vowel, so the rules don't settle it`);
  if ((sheva === 'vocal') !== VOCAL_REASONS.has(reason)) throw new Error(`Word ${word.word}: the word bank has the Sheva under ${word.parts[at].form} ${sheva}, but by where it sits (${reason}) it isn't`);
  return { word, at, reason };
}

export const isVocal = ({ word, at }: ShevaQuestion) => word.parts[at].sheva!.said === 'vocal';

/** Whether any of a word's letters has a Sheva, shown as written in the syllable practices. */
export const hasSheva = (word: SplitWord) => word.parts.some((p) => p.sheva);

/** How a word's syllables were marked open or closed: right, one syllable off (a near miss), or further off. */
export interface OpenClosedResult {
  mark: SplitMark;
  /** The syllables marked wrong, by index in reading order. */
  wrong: number[];
}

/** Each syllable marked closed (true) or open (false), against the word's own. */
export function markOpenClosed(word: SplitWord, closed: boolean[]): OpenClosedResult {
  const wrong = syllablesIn(word).flatMap((s, i) => (closed[i] === s.closed ? [] : [i]));
  return { mark: wrong.length === 0 ? 'right' : wrong.length === 1 && closed.length > 1 ? 'close' : 'miss', wrong };
}

/** Why a syllable is open or closed: it ends in its vowel, a silent letter, a vowel letter, or a letter with no vowel. */
export const syllableEnd = (s: Syllable): SplitRole => s.parts.at(-1)!.role;

/** A split practice (or an open or closed, or doubled or not, one): the words left to ask, the current one first. */
export interface SplitPractice<T = SplitWord> {
  queue: T[];
  correct: number;
  missed: number;
}

export const startSplitPractice = <T = SplitWord>(words: T[]): SplitPractice<T> => ({ queue: [...words], correct: 0, missed: 0 });

/** Past the current word. A miss sends it back `gap` words later. */
export function advanceSplit<T>(practice: SplitPractice<T>, right: boolean, gap: number): SplitPractice<T> {
  const [current, ...rest] = practice.queue;
  if (!current) return practice;
  if (right) return { ...practice, queue: rest, correct: practice.correct + 1 };
  const at = Math.min(gap, rest.length);
  return { queue: [...rest.slice(0, at), current, ...rest.slice(at)], correct: practice.correct, missed: practice.missed + 1 };
}

/**
 * Whether the rules the Syllables lessons teach settle where a word splits, so a
 * syllable splitting practice can ask it: every Sheva in it is one they settle
 * and the word bank says the same about. Not one after a long vowel, which turns
 * on stress (לָיְלָה, שֹׁפְטֵי), unless that's וּ "and".
 */
export function isSettled(word: SplitWord): boolean {
  return word.parts.every((part, at) => {
    if (!part.sheva) return true;
    const reason = shevaReason(word, at);
    // After וּ "and", which is a syllable of its own and never has the stress, it starts the next one: וּבְכָל `u-ve-khol`.
    const afterAnd = at === 1 && word.parts[0].role === 'vowel' && word.parts[0].form === nfc('וּ');
    if (afterAnd) return part.sheva.said === 'vocal';
    return reason !== 'long' && (part.sheva.said === 'vocal') === VOCAL_REASONS.has(reason);
  });
}

/**
 * What a word gives a syllable splitting practice to work on, for mixing a
 * round: a Sheva to tell vocal from silent, a doubled letter to split through,
 * or neither (vowel letters, a silent Alef, closed syllables).
 */
export type SplitTopic = 'sheva' | 'doubled' | 'plain';

export const splitTopic = (word: SplitWord): SplitTopic => (hasSheva(word) ? 'sheva' : hasDoubled([word]) ? 'doubled' : 'plain');

/** The order topics are dealt in, so a round short of one topic still gets the others. */
const SPLIT_TOPICS: SplitTopic[] = ['sheva', 'doubled', 'plain'];

/** Words in a round of a syllable splitting practice, unless the outline gives it a `roundSize`. */
export const SPLIT_ROUND_SIZE = 25;

/**
 * How a word's vowel slides into its last letter, which still closes the
 * syllable: a furtive Patah's (רָקִיעַ `ra-kia`) or an ending Yod (אֵלַי `e-lay`).
 */
export function slideOf({ parts }: SplitWord): 'furtive' | 'yod' | undefined {
  const last = parts.at(-1)!;
  if (last.furtive) return 'furtive';
  return last.role === 'closing' && stripPoints(last.form) === 'י' ? 'yod' : undefined;
}

/** How many words with each kind of slide a syllable practice's round always has: they're rare in the text, so left to chance many rounds would have none. */
export const SLIDES_A_ROUND = 2;

/** SLIDES_A_ROUND words with each kind of slide, at random. `splitOf` is how a word splits. */
export function pickSlides<T>(words: T[], splitOf: (word: T) => SplitWord, random: () => number = Math.random): T[] {
  return (['furtive', 'yod'] as const).flatMap((kind) => shuffle(words.filter((w) => slideOf(splitOf(w)) === kind), random).slice(0, SLIDES_A_ROUND));
}

/**
 * A round of a syllable splitting practice: `size` different words, some with
 * each kind of slide (pickSlides) and the rest dealt from each topic in turn, so
 * every round has some of each, in a random order.
 */
export function splitRound(words: SplitWord[], size: number, random: () => number = Math.random): SplitWord[] {
  const round = pickSlides(words, (w) => w, random).slice(0, size);
  const byTopic = SPLIT_TOPICS.map((topic) => shuffle(words.filter((w) => splitTopic(w) === topic && !round.includes(w)), random));
  while (round.length < size && byTopic.some((pile) => pile.length > 0)) {
    for (const pile of byTopic) if (round.length < size && pile.length > 0) round.push(pile.pop()!);
  }
  return shuffle(round, random);
}
