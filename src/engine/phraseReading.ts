// Reading Practice: Genesis 1: read a verse's words in a row, a word after
// another, with every mark the text has (src/data/phrases.ts). A verse is one
// line, typed straight through. Its phrases are still there in it (`parts`):
// they're what the screen shows at a time, and how the English is cut.
//
// Nothing is checked until the verse's last word is typed: the words are read
// as one line, like a verse is. Then each word is right or not (isRight, as
// any word read with its vowels), and a missed word quietly comes back on its
// own straight after its verse.
//
// The English is in pieces, each tied to its Hebrew word, so it can fill in as
// the words are typed and the two lines can light each other up.

import { nfc } from './hebrew';
import type { VerseText } from './types';
import { addReading, isRight, MAX_READING_MS, normalizeAnswer, type Reading, type WordItem } from './words';
import type { Lesson } from './lessons';
import type { PracticeProgress } from './storage';

/** The line that joins two words (עַל־פְּנֵי). The words on either side are read on their own. */
export const MAQAF = '\u05BE';
/** A Kamats said `o`: the pointed bank's own code point for it (src/data/exceptionWords.ts). The text writes a Kamats. */
const KAMATS_KATAN = '\u05C7';
const KAMATS = '\u05B8';

/** A word as the text writes it, so one from the pointed bank can be found by one from a verse. */
export const asInText = (word: string): string => nfc(word).replace(KAMATS_KATAN, KAMATS);

export interface PhraseWord {
  /** The word, read with its vowels and shown with every mark. */
  item: WordItem;
  /** Whether a maqaf joins it to the next word. */
  joined: boolean;
}

/** A piece of a phrase's English, in the order English says them. */
export interface EnglishPart {
  text: string;
  /** Which of the phrase's words it translates (from 0); null for a word English needs and Hebrew doesn't write. */
  word: number | null;
}

/**
 * How much of a verse a line is. A whole verse is typed, and a word on its own when it was missed (wordLine); a
 * verse's phrases are the parts of its line.
 */
export type PhraseLevel = 'word' | 'phrase' | 'half' | 'verse';

/** A line: a word, a phrase, a half verse or a verse. */
export interface Phrase {
  /** Its own in the bank: "Genesis 1:2 a2" (the second phrase of the first half), "Genesis 1:2 a", "Genesis 1:2". */
  id: string;
  /** Where it's from, as shown: "Genesis 1:2". */
  ref: string;
  level: PhraseLevel;
  words: PhraseWord[];
  english: EnglishPart[];
  /**
   * The phrases it's made of, each with where its first word is in this line.
   * A phrase is made of itself, and so is a word on its own.
   */
  parts: { phrase: Phrase; at: number }[];
}

/** A verse, as each level reads it. */
export interface PhraseVerse {
  ref: string;
  phrases: Phrase[];
  halves: Phrase[];
  verse: Phrase;
}

/**
 * A verse as the text writes it, words a space apart or joined by a maqaf: what its recording is saved under
 * (public/audio/manifest.json). From the verse's text, or from its words once they're built (they're the same).
 */
export function verseText(verse: VerseText | Phrase): string {
  const written =
    'words' in verse
      ? verse.words.map((w, i) => w.item.word + (i === verse.words.length - 1 ? '' : w.joined ? MAQAF : ' ')).join('')
      : verse.halves.flat().map((p) => p.he.trim().split(/\s+/).join(' ')).join(' ');
  return nfc(written).replaceAll(KAMATS_KATAN, KAMATS);
}

/** The words of a phrase as written: a space apart, or joined by a maqaf, which stays with the word before it. */
function wordsOf(he: string): { word: string; joined: boolean }[] {
  return nfc(he)
    .trim()
    .split(/\s+/)
    .flatMap((token) => {
      const words = token.split(MAQAF).filter(Boolean);
      return words.map((word, i) => ({ word, joined: i < words.length - 1 }));
    });
}

/** Every word the verses have, once each, in the order they're first read: what the lesson's word bank needs. */
export function phraseBankWords(verses: VerseText[]): string[] {
  return [...new Set(verses.flatMap((v) => v.halves.flatMap((half) => half.flatMap((p) => wordsOf(p.he).map((w) => w.word)))))];
}

/** Lines read one after another, as one line. */
function joined(id: string, ref: string, level: PhraseLevel, lines: Phrase[]): Phrase {
  const parts: Phrase['parts'] = [];
  const english: EnglishPart[] = [];
  let at = 0;
  for (const line of lines) {
    for (const part of line.parts) parts.push({ phrase: part.phrase, at: at + part.at });
    for (const piece of line.english) english.push({ text: piece.text, word: piece.word === null ? null : piece.word + at });
    at += line.words.length;
  }
  return { id, ref, level, words: lines.flatMap((l) => l.words), english, parts };
}

/**
 * The verses as the practice reads them. `itemOf` gives a word of the text as
 * the lesson reads it (from the lesson's word bank), or nothing if it isn't
 * there. Halves are a, b; a half's phrases a1, a2.
 */
export function buildPhrases(verses: VerseText[], itemOf: (word: string) => WordItem | undefined): PhraseVerse[] {
  return verses.map((verse) => {
    if (verse.halves.length === 0 || verse.halves.some((h) => h.length === 0)) throw new Error(`${verse.ref}: a verse needs halves, and each half a phrase`);
    const halves = verse.halves.map((half, h) => {
      const name = String.fromCharCode(97 + h);
      const phrases = half.map((text, p): Phrase => {
        const id = `${verse.ref} ${name}${p + 1}`;
        const words = wordsOf(text.he).map(({ word, joined }) => {
          const item = itemOf(word);
          if (!item) throw new Error(`${id}: ${word} isn't in the lesson's words`);
          return { item, joined };
        });
        if (words.length === 0) throw new Error(`${id}: a phrase needs words`);
        const english = text.en.map(([piece, word]): EnglishPart => {
          if (word !== undefined && !(Number.isInteger(word) && word >= 1 && word <= words.length)) {
            throw new Error(`${id}: "${piece}" is tied to word ${word}, but the phrase has ${words.length}`);
          }
          return { text: piece, word: word === undefined ? null : word - 1 };
        });
        if (english.every((e) => e.word === null)) throw new Error(`${id}: none of its English is tied to a word`);
        const phrase: Phrase = { id, ref: verse.ref, level: 'phrase', words, english, parts: [] };
        phrase.parts = [{ phrase, at: 0 }];
        return phrase;
      });
      return { phrases, half: joined(`${verse.ref} ${name}`, verse.ref, 'half', phrases) };
    });
    return {
      ref: verse.ref,
      phrases: halves.flatMap((h) => h.phrases),
      halves: halves.map((h) => h.half),
      verse: joined(verse.ref, verse.ref, 'verse', halves.map((h) => h.half)),
    };
  });
}

/** How many verses the first rounds read, the first time through: a few at first, more as reading gets quicker. */
export const PHRASE_RAMP = [2, 2, 2, 3, 3, 4];
/** How many verses a round reads after the ramp, and every time through after the first. */
export const PHRASE_ROUND_VERSES = 5;
/** The fewest verses a round leaves for the last one: any fewer and this round reads them too, so a time through doesn't end on a round of one. */
const PHRASE_LEFTOVER = 2;

/** How many verses each round of a time through `total` verses reads, in order, from the sizes in `ramp` and then PHRASE_ROUND_VERSES. */
export function roundSizes(total: number, ramp: number[]): number[] {
  const sizes: number[] = [];
  for (let left = total; left > 0; ) {
    let size = Math.min(left, ramp[sizes.length] ?? PHRASE_ROUND_VERSES);
    if (left - size < PHRASE_LEFTOVER) size = left;
    sizes.push(size);
    left -= size;
  }
  return sizes.length ? sizes : [0];
}

/** The rounds of the first time through the bank (`ramp`, then PHRASE_ROUND_VERSES), and of every time after it (all PHRASE_ROUND_VERSES). */
const passes = (bank: PhraseVerse[], ramp: number[]) => ({ first: roundSizes(bank.length, ramp), again: roundSizes(bank.length, []) });

const sum = (sizes: number[]) => sizes.reduce((total, size) => total + size, 0);

/**
 * How many rounds read the bank from its first verse to its last, the first time through, which completes the lesson.
 * `ramp` is how many verses the first rounds read (PhrasePassage's `ramp`).
 */
export const phraseRounds = (bank: PhraseVerse[], ramp: number[] = PHRASE_RAMP): number => passes(bank, ramp).first.length;

/**
 * The verses round `round` (from 0) reads, a phrase at a time: the next few in
 * the order the text has them, on from where the round before stopped. The
 * first time through, rounds start small and grow (`ramp`, PHRASE_RAMP unless
 * the passage has its own); every time after, they're PHRASE_ROUND_VERSES. The round that reaches the last verse
 * stops there (taking in a verse or two more rather than leave them for a round
 * of their own), and the one after it starts again from the first.
 */
export function phraseRound(bank: PhraseVerse[], round: number, ramp: number[] = PHRASE_RAMP): PhraseVerse[] {
  // A round count that isn't one (bad saved data) starts from the first verse.
  const nth = Number.isInteger(round) && round > 0 ? round : 0;
  const { first, again } = passes(bank, ramp);
  const [sizes, at] = nth < first.length ? [first, nth] : [again, (nth - first.length) % again.length];
  const start = sum(sizes.slice(0, at));
  return bank.slice(start, start + sizes[at]);
}

/**
 * What `rounds` rounds have read between them: how many verses, counting a
 * verse again each time it's read (reps, as words and letters are counted),
 * the verses themselves, each once and in the order of the text, and the first
 * verse no round has read yet, if the bank has one.
 */
export function versesRead(bank: PhraseVerse[], rounds: number, ramp: number[] = PHRASE_RAMP): { times: number; verses: PhraseVerse[]; next: PhraseVerse | null } {
  // A round count that isn't one (bad saved data) has read nothing.
  const done = Number.isInteger(rounds) && rounds > 0 ? rounds : 0;
  const { first, again } = passes(bank, ramp);
  if (done < first.length) {
    const verses = bank.slice(0, sum(first.slice(0, done)));
    return { times: verses.length, verses, next: bank[verses.length] ?? null };
  }
  // Every time through the bank reads each verse once; the rounds since then have read the first verses again.
  const after = done - first.length;
  const times = bank.length * (1 + Math.floor(after / again.length)) + sum(again.slice(0, after % again.length));
  return { times, verses: bank, next: null };
}

/** How many times `rounds` rounds have read each verse of the bank, in its order. */
export function versesReadTimes(bank: PhraseVerse[], rounds: number, ramp: number[] = PHRASE_RAMP): number[] {
  const { times, verses } = versesRead(bank, rounds, ramp);
  // Before the bank has been read through, its first verses have been read once; after, every verse has, and the first ones once more.
  if (verses.length < bank.length || bank.length === 0) return bank.map((_, i) => (i < verses.length ? 1 : 0));
  return bank.map((_, i) => Math.floor(times / bank.length) + (i < times % bank.length ? 1 : 0));
}

/** How much of the passage the rounds done have read, as a whole percent: its verses read at least once (versesRead) of all of them. */
export function passageDone(bank: PhraseVerse[], rounds: number, ramp: number[] = PHRASE_RAMP): number {
  if (bank.length === 0) return 0;
  return Math.min(100, Math.round((100 * versesRead(bank, rounds, ramp).verses.length) / bank.length));
}

/** What the reading practices have read between them (readingTogether). */
export interface ReadTogether {
  /** Verses, counting a verse again each time it's read (versesRead). */
  verses: number;
  words: number;
  letters: number;
}

/**
 * What every reading practice (each lesson with `phrases`: The Creation Narrative, Psalms 1 and 2) has read between
 * them, from their records. How far through its own passage each one is stays its own (passageDone); these totals are
 * shared, since reading verses is reading verses, whichever passage they're from.
 */
export function readingTogether(lessons: Lesson[], records: PracticeProgress): ReadTogether {
  const total: ReadTogether = { verses: 0, words: 0, letters: 0 };
  for (const lesson of lessons) {
    const bank = lesson.rounds?.phrases;
    const record = records[lesson.id];
    if (!bank || !record) continue;
    total.verses += versesRead(bank, record.rounds, lesson.rounds?.passage?.ramp).times;
    // Saved totals as addReading cleans them, adding nothing: a count an older version saved as null (NaN) is 0.
    const reading = record.reading && addReading(record.reading, { words: 0, letters: 0, ms: 0 });
    total.words += reading?.words ?? 0;
    total.letters += reading?.letters ?? 0;
  }
  return total;
}

/**
 * A word of a phrase as a line of its own, as a missed word comes back: the word, and its English on its own
 * (englishOf), if it has any. A word already on its own is itself.
 */
export function wordLine(phrase: Phrase, word: number): Phrase {
  if (phrase.level === 'word') return phrase;
  const english = englishOf(phrase, word);
  const line: Phrase = {
    id: `${phrase.id} w${word + 1}`,
    ref: phrase.ref,
    level: 'word',
    words: [{ ...phrase.words[word], joined: false }],
    english: english ? [{ text: english, word: 0 }] : [],
    parts: [],
  };
  line.parts = [{ phrase: line, at: 0 }];
  return line;
}

/** One round: its verses, each a line, and the words that come back after a miss. */
export interface PhrasePractice {
  /** The verses the round reads, in order. */
  verses: PhraseVerse[];
  /** The lines in the order asked: each verse, and after it the words of it that came back. */
  phrases: Phrase[];
  /** Which of `phrases` is one coming back after a miss. */
  again: boolean[];
  /** How many have been answered: the index of the current one. */
  answered: number;
  /** How much reading the round has had (see answerPhrase). */
  reading: Reading;
}

export function startPhrasePractice(verses: PhraseVerse[]): PhrasePractice {
  const phrases = verses.map((v) => v.verse);
  return { verses, phrases, again: phrases.map(() => false), answered: 0, reading: { words: 0, letters: 0, ms: 0 } };
}

/**
 * Whether a word of a line was read right. A doubled letter can be typed once
 * (`hamayim`), and hyphens between syllables, as Sight Reading Syllables wants
 * them, aren't needed here, and don't make a reading wrong.
 */
export const isRightOnLine = (item: WordItem, typed: string): boolean => isRight(item, typed.replaceAll('-', ''));

/** Whether each word of a line was read right, from what was typed for each. */
export function checkPhrase(phrase: Phrase, typed: string[]): boolean[] {
  return phrase.words.map((w, i) => isRightOnLine(w.item, typed[i] ?? ''));
}

/** What became of words typed into a line (takeWords). */
export interface Take {
  /** Every word of the line taken so far, as typed. */
  typed: string[];
  /** Which words of the line were taken just now. */
  taken: number[];
  /** What's in the box now. */
  box: string;
  /** A word was sent back to type again (the task misread, not the Hebrew): where it was in `words`. It's in the box. */
  sentBack: number | null;
  /** The line's last word is in the box and a space came after it: a space doesn't check a line, so it waits there. */
  waits: boolean;
}

/**
 * Take words typed into a line that has `typed` already: `words` are finished
 * (a space came after each, or Enter), `rest` is still being typed. Each goes
 * under the next word of the line, in turn, so several at once (pasted, or
 * dictated) are each taken, and one of nothing but spaces is none at all.
 *
 * The last word of the line is only taken with `check` (Enter, or the Check
 * button): a space after it leaves it in the box, so a line is never checked,
 * or its review skipped, by a space too many. A word that `slips` (the task
 * misread) is left in the box to type again, and nothing after it is taken.
 */
export function takeWords(
  phrase: Phrase,
  typed: string[],
  words: string[],
  rest: string,
  { check, slips }: { check: boolean; slips: (item: WordItem, word: string) => boolean },
): Take {
  const next = [...typed];
  const taken: number[] = [];
  const total = phrase.words.length;
  for (const [i, word] of words.entries()) {
    if (!word) continue;
    if (next.length >= total) break;
    if (next.length === total - 1 && !check) {
      // The space came in the middle of it: what's after is the rest of the word.
      const whole = i === words.length - 1 ? word + rest : word;
      return { typed: next, taken, box: whole, sentBack: null, waits: true };
    }
    if (slips(phrase.words[next.length].item, word)) return { typed: next, taken, box: word, sentBack: i, waits: false };
    taken.push(next.length);
    next.push(normalizeAnswer(word));
  }
  return { typed: next, taken, box: next.length >= total ? '' : rest, sentBack: null, waits: false };
}

/**
 * Move past the current line. `right` says which of its words were read right.
 * Each missed word comes back on its own (wordLine), as Full Sight Reading asks
 * a word, once the rest of its verse is read, so the verse's page still follows
 * after it, in the order the text has them, and again each time it's missed.
 * One already waiting isn't added twice.
 *
 * `readMs`, the time from the line appearing to its last word, adds to the
 * round's reading with the line's words and letters, right or not: it's the
 * reading that counts. A word that came back adds nothing, since it was read
 * already.
 */
export function answerPhrase(practice: PhrasePractice, right: boolean[], readMs: number): PhrasePractice {
  const current = practice.phrases[practice.answered];
  if (!current) return practice;
  const next = practice.answered + 1;
  const waiting = new Set(practice.phrases.slice(next).map((p) => p.id));
  const missed = current.parts
    .flatMap(({ phrase, at }) => phrase.words.flatMap((_, i) => (right[at + i] ? [] : [wordLine(phrase, i)])))
    .filter((w) => !waiting.has(w.id));
  const phrases = [...practice.phrases];
  const again = [...practice.again];
  // At the end of the verse: where the next one starts.
  const nextVerse = phrases.findIndex((p, i) => i >= next && p.ref !== current.ref);
  const at = nextVerse === -1 ? phrases.length : nextVerse;
  phrases.splice(at, 0, ...missed);
  again.splice(at, 0, ...missed.map(() => true));
  const reading = practice.again[practice.answered]
    ? practice.reading
    : {
        words: practice.reading.words + current.words.length,
        letters: practice.reading.letters + current.words.reduce((n, w) => n + w.item.letters.length, 0),
        // A word's reading counts for so long at most (MAX_READING_MS), so a line's for that long a word.
        ms: practice.reading.ms + Math.min(Math.max(readMs, 0), MAX_READING_MS * current.words.length),
      };
  return { ...practice, phrases, again, answered: next, reading };
}

/** Where a round has got to, for showing it somewhere else: in the passage beside it (ReaderSection). */
export interface RoundPlace {
  /** The verse being read, from 0 in the round. */
  verse: number;
  /** How many of the round's verses are read. One is once it's checked, before the words of it that come back. */
  read: number;
  /** The first and last word of what's being read: a phrase of the verse, all of it once it's checked, or the one word that's come back. */
  words: [number, number];
  /** The word to type; null with nothing left to. */
  word: number | null;
}

/** `typed`: how many of the current line's words are. `shown`: whether all of it is shown, checked. */
export function roundPlace({ verses, phrases, again, answered }: PhrasePractice, typed: number, shown: boolean): RoundPlace {
  const line = phrases[answered];
  const verse = verses.findIndex((v) => v.ref === line.ref);
  const whole = verses[verse].verse;
  if (again[answered]) {
    const word = whole.words.findIndex((_, i) => {
      const part = whole.parts[partOf(whole, i)];
      return wordLine(part.phrase, i - part.at).id === line.id;
    });
    return { verse, read: verse + 1, words: [word, word], word };
  }
  const last = whole.words.length - 1;
  if (shown) return { verse, read: verse + 1, words: [0, last], word: null };
  const part = whole.parts[partOf(whole, Math.min(typed, last))];
  return { verse, read: verse, words: [part.at, part.at + part.phrase.words.length - 1], word: typed > last ? null : typed };
}

/** Whether anything in the round has been read yet: a word of it typed, if not a verse. */
export const isRoundBegun = ({ verse, read, word }: RoundPlace): boolean => verse > 0 || read > 0 || word !== 0;

export function isPhraseRoundOver(practice: PhrasePractice): boolean {
  return practice.answered >= practice.phrases.length;
}

/** Which part of a line (which phrase of a verse) a word is in. */
export function partOf(phrase: Phrase, word: number): number {
  let found = 0;
  phrase.parts.forEach((part, i) => {
    if (part.at <= word) found = i;
  });
  return found;
}

/**
 * For each piece of the English, the word that brings it in as the line is
 * typed: its own, or for a word Hebrew doesn't write, the word of the piece
 * after it (the one before it, if it comes last). Those words are nearly all
 * the start of what follows ("has" not walked, "it was" good, "is" in it), so
 * that's what they come in with and light up with.
 */
export function englishOwners(phrase: Phrase): number[] {
  const own = phrase.english.map((e) => e.word);
  return own.map((word, i) => {
    if (word !== null) return word;
    const before = own.slice(0, i).reverse().find((w) => w !== null);
    const after = own.slice(i + 1).find((w) => w !== null);
    return after ?? before ?? 0;
  });
}

/**
 * A word's English on its own (beside a missed word looked at closely, and
 * read out with a word): its pieces together, without the sentence's
 * punctuation. Empty for a word with no English of its own (אֵת).
 */
export function englishOf(phrase: Phrase, word: number): string {
  return phrase.english
    .filter((e) => e.word === word)
    .map((e) => e.text.replace(/[.,;:!?“”"]/g, '').trim())
    .join(' ');
}
