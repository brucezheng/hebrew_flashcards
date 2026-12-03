// Word practice: words from a word bank, unpointed, and you type each one's
// transliteration letter by letter (אלהים → 'lhym). Every session draws a fresh
// set of words, more common words more often, and asks the short, common ones first. Like letter practice, it lasts
// until every word has been answered correctly; a missed word comes back a few
// words later.

import { isMark, nfc } from './hebrew';
import type { LetterEntry, WordBankEntry } from './types';

export interface WordLetter {
  /** The letter as written in the word (no marks). */
  letter: string;
  name: string;
  translit: string;
}

export interface WordItem {
  /** Unpointed, NFC. */
  word: string;
  /** How often it occurs in the text the bank comes from. */
  count: number;
  /** Its letters in reading order (right to left). */
  letters: WordLetter[];
  /** The expected answer: the letters' transliterations, joined. */
  translit: string;
}

/**
 * The letter a bare ש is read as. The lessons only teach ש with its dot (שׁ
 * Shin, שׂ Sin), and an unpointed word doesn't say which it is, so for now
 * it's always Shin.
 */
export const BARE_SHIN = 'שׁ';

/** Bare letter → how it's read: each letter card without a dagesh or dot, plus bare ש. */
export function letterTable(letters: LetterEntry[]): Map<string, WordLetter> {
  const table = new Map<string, WordLetter>();
  for (const l of letters) {
    const letter = nfc(l.letter);
    if (Array.from(letter).some(isMark)) continue;
    table.set(letter, { letter, name: l.name, translit: l.translit });
  }
  const shin = letters.find((l) => nfc(l.letter) === nfc(BARE_SHIN));
  if (!shin) throw new Error(`No letter ${BARE_SHIN} in the alphabet data`);
  table.set('ש', { letter: 'ש', name: shin.name, translit: shin.translit });
  return table;
}

export function wordItem(entry: WordBankEntry, table: Map<string, WordLetter>): WordItem {
  const word = nfc(entry.word);
  const letters = Array.from(word).map((ch) => {
    const letter = table.get(ch);
    if (!letter) throw new Error(`Word ${word}: "${ch}" isn't a bare Hebrew letter`);
    return letter;
  });
  return { word, count: entry.count, letters, translit: letters.map((l) => l.translit).join('') };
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
        if (/[a-z]/.test(char)) continue;
        if (!found.has(char)) found.set(char, new Set());
        found.get(char)!.add(l.letter);
      }
    }
  }
  return [...found].map(([char, letters]) => ({ char, letters: [...letters] }));
}

/** Other ways of typing ' (curly quotes, modifier letters…) and ẖ (ḥ, the more common scholarly spelling). */
const APOSTROPHE_LIKE = /[‘’‛ʼʾʿ`´′]/g;

/** What an answer is compared as: trimmed, lower case, no spaces, look-alike characters unified. */
export function normalizeAnswer(text: string): string {
  return nfc(nfc(text).toLowerCase())
    .replace(APOSTROPHE_LIKE, "'")
    .replace(/ḥ/g, 'ẖ') // ḥ → ẖ
    .replace(/\s+/g, '');
}

export function isRight(item: WordItem, answer: string): boolean {
  return normalizeAnswer(answer) === item.translit;
}

// ---------- Practice ----------

export const WORDS_PER_SESSION = 10;
/** A missed word comes back this many words later. */
export const WORD_RETRY_GAP = 3;

export interface WordPractice {
  /** Words still to answer; queue[0] is the current one. */
  queue: WordItem[];
  /** Words in the practice (not counting repeats). */
  total: number;
  /** Words answered correctly so far. */
  correct: number;
  /** Wrong answers so far. */
  missed: number;
  /** Words answered wrong at least once. */
  missedWords: string[];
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

/** A round of words, easiest first (see easiestFirst). */
export function startWordPractice(bank: WordItem[], random: Random = Math.random, count = WORDS_PER_SESSION): WordPractice {
  const queue = pickWords(bank, count, random).sort(easiestFirst);
  return { queue, total: queue.length, correct: 0, missed: 0, missedWords: [] };
}

/** Move past the current word. A wrong answer sends it back WORD_RETRY_GAP words later. */
export function answerWord(practice: WordPractice, wasCorrect: boolean): WordPractice {
  const [current, ...rest] = practice.queue;
  if (!current) return practice;
  if (wasCorrect) return { ...practice, queue: rest, correct: practice.correct + 1 };
  const at = Math.min(WORD_RETRY_GAP, rest.length);
  const missedWords = practice.missedWords.includes(current.word) ? practice.missedWords : [...practice.missedWords, current.word];
  return { ...practice, queue: [...rest.slice(0, at), current, ...rest.slice(at)], missed: practice.missed + 1, missedWords };
}
