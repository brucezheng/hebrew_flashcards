// Word practice: words from a word bank, and you type each one's
// transliteration: letter by letter for unpointed words (אלהים → 'lhym), or
// for pointed ones syllable by syllable (e-lo-him) or whole. It goes in rounds of a few
// words, asked once each, short and common ones first. Each round draws fresh
// words, more common words more often, after any missed in earlier rounds:
// a missed word comes back at the start of the next round.

import { isLetter, isMark, nfc } from './hebrew';
import type { LetterEntry, VowelEntry, WordAnswer, WordBankEntry } from './types';

export interface WordLetter {
  /** The letter as written in the word, with its dot if it keeps one (בּ); for a pointed word, a whole syllable. */
  letter: string;
  name: string;
  translit: string;
  /** Phrases: what the word means. */
  gloss?: string;
}

export interface WordItem {
  /** NFC: unpointed, with only the dots that change a sound, or fully pointed. */
  word: string;
  /** How often it occurs in the text the bank comes from. */
  count: number;
  /** Its letters in reading order (right to left); for a pointed word, its syllables. */
  letters: WordLetter[];
  /** The expected answer: the parts' transliterations, joined by `joiner`. */
  translit: string;
  /** What goes between the parts' transliterations: '-' between syllables, ' ' between words, or nothing. */
  joiner: '' | '-' | ' ';
  /** Real words: what it means. */
  gloss?: string;
  /** Sentences: a translation, and where it's from. */
  translation?: string;
  ref?: string;
  /** What the first rounds make sure to cover (see plannedRounds): its letters, or for a pointed word its vowels. */
  covers: string[];
}

/** A word split into its letters, each with the marks written on it. */
export function splitLetters(word: string): string[] {
  const out: string[] = [];
  for (const ch of nfc(word).normalize('NFD')) {
    if (isLetter(ch) || out.length === 0) out.push(ch);
    else out[out.length - 1] += ch;
  }
  return out.map(nfc);
}

/**
 * The letter a bare ש is read as. The lessons teach ש as Shin, sh or s, and an
 * unpointed word doesn't say which it is, so it's read as Shin (sh); s is taken
 * as a dot reading (Sin, שׂ).
 */
export const BARE_SHIN = 'שׁ';

/** Letter as written → how it's read: each letter card, with or without its dot, plus bare ש. */
export function letterTable(letters: LetterEntry[]): Map<string, WordLetter> {
  const table = new Map<string, WordLetter>();
  for (const l of letters) {
    const letter = nfc(l.letter);
    table.set(letter, { letter, name: l.name, translit: l.translit });
  }
  const shin = letters.find((l) => nfc(l.letter) === nfc(BARE_SHIN));
  if (!shin) throw new Error(`No letter ${BARE_SHIN} in the alphabet data`);
  table.set('ש', { letter: 'ש', name: shin.name, translit: shin.translit });
  return table;
}

/** The vowel signs in a pointed word (and the dagesh), for plannedRounds to cover. */
const vowelMarks = (word: string) => [...new Set(Array.from(nfc(word).normalize('NFD')).filter(isMark))];

export function wordItem(entry: WordBankEntry, table: Map<string, WordLetter>, answer: WordAnswer = 'letters'): WordItem {
  const word = nfc(entry.word);
  const meaning = { gloss: entry.gloss, translation: entry.translation, ref: entry.ref };
  if (entry.words) {
    if (answer !== 'phrase') throw new Error(`Phrase ${word}: a phrase is answered word by word`);
    const letters = entry.words.map((w) => ({ letter: nfc(w.he), name: '', translit: w.translit, gloss: w.gloss }));
    if (letters.map((l) => l.letter).join(' ') !== word) throw new Error(`Phrase ${word}: its words don't spell it`);
    return { word, count: entry.count, letters, joiner: ' ', covers: vowelMarks(word), translit: letters.map((l) => l.translit).join(' '), ...meaning };
  }
  if (entry.syllables) {
    if (answer !== 'syllables' && answer !== 'word') throw new Error(`Word ${word}: a pointed word is answered by syllable, or whole`);
    const joiner = answer === 'syllables' ? '-' : '';
    const letters = entry.syllables.map((s) => ({ letter: nfc(s.he), name: '', translit: s.translit }));
    if (nfc(letters.map((l) => l.letter).join('')) !== word) throw new Error(`Word ${word}: its syllables don't spell it`);
    return { word, count: entry.count, letters, joiner, covers: vowelMarks(word), translit: letters.map((l) => l.translit).join(joiner), ...meaning };
  }
  if (answer !== 'letters') throw new Error(`Word ${word}: answering ${answer} needs its syllables`);
  const letters = splitLetters(word).map((ch) => {
    const letter = table.get(ch);
    if (!letter) throw new Error(`Word ${word}: "${ch}" isn't a Hebrew letter`);
    return letter;
  });
  return {
    word,
    count: entry.count,
    letters,
    joiner: '',
    covers: [...new Set(letters.map((l) => l.letter))],
    translit: letters.map((l) => l.translit).join(''),
  };
}

/**
 * Syllables of one letter plus one vowel, for the vowel Sight Reading levels:
 * every one of `consonants` with every one of `vowels` (מָ ma, שֻׁ shu, בּוֹ bo).
 * A syllable starting with א or ע is just its vowel: the ' isn't written at
 * the start of a word. A vowel letter isn't put on ו or י (וּו, יִי).
 */
export function syllableBank(consonants: LetterEntry[], vowels: VowelEntry[]): WordBankEntry[] {
  const out: WordBankEntry[] = [];
  for (const c of consonants) {
    for (const v of vowels) {
      if (v.kind === 'vowel letter' && ['ו', 'י'].includes(c.letter)) continue;
      const he = nfc(c.letter + v.sign);
      const translit = (c.translit === "'" ? '' : c.translit) + v.translit;
      out.push({ word: he, count: 1, syllables: [{ he, translit }] });
    }
  }
  return out;
}

/**
 * The characters an answer can need that aren't on an English keyboard (' for
 * א and ע, ẖ for ח), each with the letters it stands for. The practice shows a
 * button for each.
 */
export function specialCharacters(items: WordItem[]): { char: string; letters: string[] }[] {
  const found = new Map<string, Set<string>>();
  for (const item of items) {
    for (const l of item.letters) {
      for (const char of Array.from(l.translit)) {
        if (/[a-z\- ]/.test(char)) continue;
        if (!found.has(char)) found.set(char, new Set());
        found.get(char)!.add(l.letter);
      }
    }
  }
  return [...found].map(([char, letters]) => ({ char, letters: [...letters] }));
}

/** Other ways of typing ' (curly quotes, modifier letters…) and ẖ (ḥ, the more common scholarly spelling). */
const APOSTROPHE_LIKE = /[‘’‛ʼʾʿ`´′]/g;

/** Ways of typing the break between syllables: a hyphen or dash, a space, a dot. */
const SYLLABLE_BREAK = /[\s\-‐‑‒–—·.]+/g;

/**
 * What an answer is compared as: trimmed, lower case, look-alike characters
 * unified. With `joiner` '-' (syllable by syllable), any break between
 * syllables becomes a hyphen; otherwise spaces and hyphens are dropped.
 */
export function normalizeAnswer(text: string, joiner: '' | '-' | ' ' = ''): string {
  const t = nfc(nfc(text).toLowerCase())
    .replace(APOSTROPHE_LIKE, "'")
    .replace(/ḥ/g, 'ẖ') // ḥ → ẖ
    .trim();
  return joiner === '-' ? t.replace(SYLLABLE_BREAK, '-').replace(/^-|-$/g, '') : t.replace(SYLLABLE_BREAK, '');
}

export function isRight(item: WordItem, answer: string): boolean {
  return normalizeAnswer(answer, item.joiner) === normalizeAnswer(item.translit, item.joiner);
}

/**
 * A syllable-by-syllable answer with no breaks in it, for a word of more than
 * one syllable: they've typed the whole word. The practice asks again with
 * the hyphens rather than checking it.
 */
export function missingBreaks(item: WordItem, answer: string): boolean {
  return item.joiner === '-' && item.letters.length > 1 && !normalizeAnswer(answer, '-').includes('-');
}

/** A syllable-by-syllable answer with the right sounds split in the wrong places (el-o-him). */
export function wrongSplit(item: WordItem, answer: string): boolean {
  const typed = normalizeAnswer(answer, '-');
  return item.joiner === '-' && typed !== item.translit && typed.replace(/-/g, '') === item.translit.replace(/-/g, '');
}

/**
 * Whether an answer has vowels in it (et for עת, instead of 't). No letter's
 * transliteration has a, e, i, o or u, so any of them means the learner is
 * sounding the word out rather than writing its letters. The practice doesn't
 * check such an answer: it asks for the letters again.
 */
export function hasVowels(answer: string): boolean {
  return /[aeiou]/.test(normalizeAnswer(answer));
}

/** A wrong answer that is right except for one letter read as a look-alike. */
export interface MixUp {
  /** The letter in the word. */
  letter: WordLetter;
  /** The look-alike it was read as. */
  readAs: WordLetter;
}

/**
 * The look-alike mix-up that explains a wrong answer, if one does: the answer
 * is exactly the word's transliteration with one letter swapped for a letter
 * in the same `lookAlikes` group (ח read as ה: 'lhym for אלחים). Look-alikes
 * written the same way (ט and ת are both t) can't be told apart by the answer,
 * so they never count.
 */
export function findMixUp(item: WordItem, answer: string, letters: WordLetter[], lookAlikes: string[][]): MixUp | null {
  const typed = normalizeAnswer(answer);
  if (typed === item.translit) return null;
  const byLetter = new Map(letters.map((l) => [nfc(l.letter), l]));
  for (let i = 0; i < item.letters.length; i++) {
    const letter = item.letters[i];
    const similar = new Set(lookAlikes.filter((g) => g.some((x) => nfc(x) === letter.letter)).flat().map(nfc));
    for (const other of similar) {
      const readAs = byLetter.get(other);
      if (!readAs || readAs.translit === letter.translit) continue;
      const misread = item.letters.map((l, j) => (j === i ? readAs.translit : l.translit)).join('');
      if (misread === typed) return { letter, readAs };
    }
  }
  return null;
}

/**
 * Letters whose dotted form is written differently: bare letter → its dotted
 * forms (ב → בּ b, כ → כּ k, פ → פּ p, ש → שׂ s). Words in the practice have no
 * dots, so each letter is read without one; a dotted form that is written the
 * same (גּ g, תּ t, שׁ sh) is left out, since an answer can't show it.
 */
export function dottedVariants(letters: LetterEntry[]): Map<string, WordLetter[]> {
  const table = letterTable(letters);
  const variants = new Map<string, WordLetter[]>();
  for (const l of letters) {
    const letter = nfc(l.letter);
    const bare = Array.from(letter).filter((c) => !isMark(c)).join('');
    const plain = table.get(bare);
    if (bare === letter || !plain || plain.translit === l.translit) continue;
    variants.set(bare, [...(variants.get(bare) ?? []), { letter, name: l.name, translit: l.translit }]);
  }
  return variants;
}

/** A letter read as its dotted form: פ typed as p (פּ). */
export interface DotReading {
  /** The letter in the word. */
  letter: WordLetter;
  /** Its dotted form, which the answer used. */
  readAs: WordLetter;
}

/**
 * The letters an answer read as their dotted forms, if that is the only thing
 * keeping it from being right: br'shyt for בראשית (ב as בּ), smym for שמים (ש as
 * שׂ). Null when the answer is right, or wrong in some other way too. The
 * practice doesn't count such an answer: the reading is often right for the
 * real, pointed word, so it explains the no-dots rule and asks again.
 */
export function findDotReadings(item: WordItem, answer: string, dotted: Map<string, WordLetter[]>): DotReading[] | null {
  return readAsOthers(item, answer, dotted);
}

/**
 * Yod written the way it looks: as an apostrophe (`'mym` for ימים). The
 * letters whose shape passes for a typed character, and that character.
 */
export const SHAPE_ALIKES: Record<string, string> = { י: "'" };

/** A letter typed as the character it looks like: י as '. */
export interface ShapeReading {
  letter: WordLetter;
  /** The character typed for it. */
  typed: string;
}

/**
 * The letters an answer typed as the character they look like (SHAPE_ALIKES),
 * if that is the only thing wrong with it: `'mym` for ימים. Null otherwise.
 */
export function findShapeReadings(item: WordItem, answer: string): ShapeReading[] | null {
  const shapes = new Map(
    Object.entries(SHAPE_ALIKES).map(([letter, typed]): [string, WordLetter[]] => [
      nfc(letter),
      [{ letter: nfc(letter), name: '', translit: typed }],
    ]),
  );
  return readAsOthers(item, answer, shapes)?.map(({ letter, readAs }) => ({ letter, typed: readAs.translit })) ?? null;
}

/**
 * Whether an answer is the word's transliteration with some letters (one or
 * more) written as one of their `others` instead, and nothing else different.
 * Returns the letters that were, or null (also when the answer is right).
 */
function readAsOthers(item: WordItem, answer: string, others: Map<string, WordLetter[]>): DotReading[] | null {
  const typed = normalizeAnswer(answer);
  if (typed === item.translit) return null;
  const memo = new Map<string, DotReading[] | null>();
  // Match the answer letter by letter, each as written or as one of its others.
  const from = (i: number, at: number): DotReading[] | null => {
    if (i === item.letters.length) return at === typed.length ? [] : null;
    const key = `${i}:${at}`;
    if (memo.has(key)) return memo.get(key)!;
    const letter = item.letters[i];
    let found = typed.startsWith(letter.translit, at) ? from(i + 1, at + letter.translit.length) : null;
    for (const readAs of others.get(letter.letter) ?? []) {
      if (found) break;
      const rest = typed.startsWith(readAs.translit, at) ? from(i + 1, at + readAs.translit.length) : null;
      if (rest) found = [{ letter, readAs }, ...rest];
    }
    memo.set(key, found);
    return found;
  };
  const readings = from(0, 0);
  return readings && readings.length > 0 ? readings : null;
}

/** The heading of a pair's hint in src/content/look-alikes.md: its two letters in Unicode order. */
export function lookAlikeKey(a: string, b: string): string {
  return [nfc(a), nfc(b)].sort().join(' ');
}

/**
 * Every pair of look-alikes that findMixUp can report: in the same group, both
 * among `letters`, and written differently. Each needs a hint. Keyed by lookAlikeKey.
 */
export function mixUpPairs(letters: WordLetter[], lookAlikes: string[][]): string[] {
  const byLetter = new Map(letters.map((l) => [nfc(l.letter), l]));
  const keys = new Set<string>();
  for (const group of lookAlikes) {
    for (const a of group) {
      for (const b of group) {
        const [la, lb] = [byLetter.get(nfc(a)), byLetter.get(nfc(b))];
        if (la && lb && la.translit !== lb.translit) keys.add(lookAlikeKey(a, b));
      }
    }
  }
  return [...keys];
}

/** Word banks as one: a word in more than one bank adds up its counts. */
export function mergeWordBanks(...banks: WordBankEntry[][]): WordBankEntry[] {
  const counts = new Map<string, number>();
  for (const bank of banks) for (const { word, count } of bank) counts.set(nfc(word), (counts.get(nfc(word)) ?? 0) + count);
  return [...counts].map(([word, count]) => ({ word, count }));
}

// ---------- Practice ----------

export const WORDS_PER_SESSION = 10;
/** Rounds it takes to complete a words lesson. More rounds after that are extra practice. */
export const ROUNDS_TO_COMPLETE = 2;

/** One round: each word asked once. */
export interface WordPractice {
  /** The round's words, in the order asked. */
  words: WordItem[];
  /** How many have been answered; words[answered] is the current one. */
  answered: number;
  /** Words answered wrong this round. */
  missed: string[];
}

type Random = () => number;

/**
 * How likely a word is to be picked, from how often it occurs. The square root
 * keeps the most common words coming up often without crowding out the rest.
 */
const weight = (item: WordItem) => Math.sqrt(item.count);

/** Up to `count` different words, picked at random in proportion to their weight. */
export function pickWords(bank: WordItem[], count: number, random: Random = Math.random): WordItem[] {
  // Weighted sampling without replacement (Efraimidis–Spirakis): sort by random^(1/weight).
  return bank
    .map((item) => ({ item, key: Math.pow(random(), 1 / weight(item)) }))
    .sort((a, b) => b.key - a.key)
    .slice(0, count)
    .map(({ item }) => item);
}

/** Easiest first: shorter words, then (at the same length) more common words. */
export function easiestFirst(a: WordItem, b: WordItem): number {
  return a.letters.length - b.letters.length || b.count - a.count;
}

/**
 * A round chosen ahead of time. `required` words are always asked; `filler`
 * words make way for words missed earlier.
 */
export interface PlannedRound {
  required: WordItem[];
  filler: WordItem[];
}

/**
 * The first ROUNDS_TO_COMPLETE rounds, chosen so that between them they ask
 * every letter and final form in the bank. Letters are taken rarest first; a
 * letter not yet covered brings in the most common (then shortest) word that
 * has it. Those are required. The most common other words fill the rounds
 * out, and all of them are split easiest first, so the first round is the
 * easiest. The same for everyone; later rounds are drawn at random.
 */
export function plannedRounds(bank: WordItem[], rounds = ROUNDS_TO_COMPLETE, count = WORDS_PER_SESSION): PlannedRound[] {
  const has = (w: WordItem, letter: string) => w.covers.includes(letter);
  const letters = [...new Set(bank.flatMap((w) => w.covers))];
  const rarity = (letter: string) => bank.filter((w) => has(w, letter)).length;
  const commonest = (a: WordItem, b: WordItem) => b.count - a.count || a.letters.length - b.letters.length;
  const required: WordItem[] = [];
  for (const letter of letters.sort((a, b) => rarity(a) - rarity(b) || a.localeCompare(b))) {
    if (required.some((w) => has(w, letter))) continue;
    required.push(bank.filter((w) => has(w, letter)).sort(commonest)[0]);
  }
  if (required.length > rounds * count) throw new Error(`Covering every letter takes ${required.length} words, more than ${rounds} rounds hold`);
  const filler = bank
    .filter((w) => !required.includes(w))
    .sort(commonest)
    .slice(0, rounds * count - required.length);
  const all = [...required, ...filler].sort(easiestFirst);
  return Array.from({ length: rounds }, (_, i) => {
    const words = all.slice(i * count, (i + 1) * count);
    return { required: words.filter((w) => required.includes(w)), filler: words.filter((w) => !required.includes(w)) };
  });
}

/**
 * A round of words, easiest first (see easiestFirst). With a plan: its
 * required words, then words missed earlier (as many as fit), then its filler.
 * Without one: the missed words, then fresh ones picked from the bank.
 */
export function startWordPractice(
  bank: WordItem[],
  carried: string[] = [],
  random: Random = Math.random,
  count = WORDS_PER_SESSION,
  plan?: PlannedRound,
): WordPractice {
  const byWord = new Map(bank.map((item) => [item.word, item]));
  const required = plan?.required ?? [];
  const again = carried
    .flatMap((w) => byWord.get(nfc(w)) ?? [])
    .filter((w) => !required.includes(w))
    .slice(0, Math.max(0, count - required.length));
  const filler = (plan?.filler ?? []).filter((w) => !again.includes(w));
  const chosen = [...required, ...again, ...filler].slice(0, count);
  const rest = bank.filter((item) => !chosen.includes(item));
  const words = [...chosen, ...pickWords(rest, count - chosen.length, random)].sort(easiestFirst);
  return { words, answered: 0, missed: [] };
}

/** Move past the current word, noting it if it was missed. */
export function answerWord(practice: WordPractice, wasCorrect: boolean): WordPractice {
  const current = practice.words[practice.answered];
  if (!current) return practice;
  const missed = wasCorrect ? practice.missed : [...practice.missed, current.word];
  return { ...practice, answered: practice.answered + 1, missed };
}

export function isRoundOver(practice: WordPractice): boolean {
  return practice.answered >= practice.words.length;
}

/**
 * The words to bring back after a round: those missed in it, then those missed
 * before that didn't fit in it. A word answered right in it is dropped.
 */
export function stillMissed(before: string[], round: WordPractice): string[] {
  const asked = new Set(round.words.map((w) => w.word));
  return [...round.missed, ...before.filter((w) => !asked.has(w))];
}
