// The Bible reader: reading the Hebrew Bible a section at a time, in rounds of a
// few verses, over and over. Pure functions; the books are in
// src/data/bibleBooks.ts and how each is divided in src/data/bibleSections.ts.
//
// What's saved is how many times each verse has been read, not each section, so
// a book can be divided another way later and keep every read. A section has
// been read as many times as its least-read verse, and it's in progress when
// some of its verses have been read once more than the rest.
//
// Reads are all that counts. How well a verse was read is never kept.

import { roundSizes, versesReadTimes, type PhraseVerse } from './phraseReading';
import type { Lesson } from './lessons';
import type { SessionLog } from './sessions';
import type { PracticeProgress } from './storage';

export interface BibleBook {
  /** In addresses (/practice/bible/genesis) and saved with its reads. */
  id: string;
  group: 'torah' | 'neviim' | 'ketuvim';
  name: string;
  hebrew: string;
  /** Before a chapter and verse: "Psalm" for Psalms, or else its name. */
  refName: string;
  /** How many verses each chapter has. */
  chapters: number[];
  /** Whether the reader has its text. */
  open: boolean;
}

export interface BibleSection {
  book: string;
  /** Empty in a book that isn't divided by hand yet. */
  title: string;
  /** Which piece of something longer it is, like a long psalm. */
  piece?: { n: number; of: number };
  /** Its first verse, counted from the start of the book (from 0). */
  from: number;
  /** How many verses it has. */
  length: number;
}

export interface BiblePart {
  sections: BibleSection[];
}

/**
 * How many times each verse has been read, as saved: by book, then chapter
 * ("1"), a count per verse in order. A chapter nobody has read isn't there, and
 * one can stop at the last verse read.
 */
export type ReaderReads = Record<string, Record<string, number[]>>;

/** The practice record the reader's rounds are kept under: how many, how much was read and how fast. */
export const READER_ID = 'bible-reader';
/** The practice that opens the reader once it's complete. */
export const READER_REQUIRES = 'reading-psalms-1-2';

/** Reads at which a section reaches each stage, from 1. */
export const STAGE_READS = [1, 3, 7, 14];

/** A section's stage: 0 (not read yet) to 4, from how many times all of it has been read. */
export const stageOf = (reads: number): number => STAGE_READS.filter((r) => reads >= r).length;

/** Where the blue deepens in a section's gutter and on its tile's bar: at the stages, and at a second read too, so each of the first few shows. */
const READ_STEPS = [1, 2, 3, 7, 14];

/** 0 to 5: how deep the blue is for something read that many times (READ_STEPS). */
export const readStep = (reads: number): number => READ_STEPS.filter((r) => reads >= r).length;

const count = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? Math.floor(v) : 0);

/** Saved reads (on this device or from the cloud), with anything that isn't a count dropped. */
export function parseReads(v: unknown): ReaderReads {
  const out: ReaderReads = {};
  if (typeof v !== 'object' || v === null) return out;
  for (const [book, chapters] of Object.entries(v)) {
    if (typeof chapters !== 'object' || chapters === null) continue;
    const kept = Object.entries(chapters).filter((e): e is [string, unknown[]] => /^\d+$/.test(e[0]) && Array.isArray(e[1]));
    if (kept.length > 0) out[book] = Object.fromEntries(kept.map(([chapter, verses]) => [chapter, Array.from(verses, count)]));
  }
  return out;
}

/** Both devices' reads together: each verse's higher count. Returns `a` itself when `b` has nothing more. */
export function mergeReads(a: ReaderReads, b: ReaderReads): ReaderReads {
  const more = missingReads(b, a);
  if (!more) return a;
  const out = { ...a };
  for (const [book, chapters] of Object.entries(more)) {
    out[book] = { ...out[book] };
    for (const [chapter, verses] of Object.entries(chapters)) {
      const mine = a[book]?.[chapter] ?? [];
      out[book][chapter] = Array.from({ length: Math.max(mine.length, verses.length) }, (_, i) => Math.max(mine[i] ?? 0, verses[i] ?? 0));
    }
  }
  return out;
}

/** The chapters of `local` with a verse read more often than `remote` says; null if there are none. */
export function missingReads(local: ReaderReads, remote: ReaderReads): ReaderReads | null {
  let out: ReaderReads | null = null;
  for (const [book, chapters] of Object.entries(local)) {
    for (const [chapter, verses] of Object.entries(chapters)) {
      if (!verses.some((n, i) => n > (remote[book]?.[chapter]?.[i] ?? 0))) continue;
      out ??= {};
      (out[book] ??= {})[chapter] = verses;
    }
  }
  return out;
}

/** The chapter and verse at an index in a book, each from 1. */
export function verseAt(book: BibleBook, index: number): { chapter: number; verse: number } {
  let left = index;
  for (const [i, verses] of book.chapters.entries()) {
    if (left < verses) return { chapter: i + 1, verse: left + 1 };
    left -= verses;
  }
  throw new Error(`${book.name} has no verse ${index}`);
}

/** Where a chapter and verse is in a book; null if it has none such. */
export function verseIndex(book: BibleBook, chapter: number, verse: number): number | null {
  if (!Number.isInteger(chapter) || !Number.isInteger(verse) || verse < 1 || !(verse <= (book.chapters[chapter - 1] ?? 0))) return null;
  return book.chapters.slice(0, chapter - 1).reduce((n, c) => n + c, 0) + verse - 1;
}

/** One more read of the verses at `indices`. */
export function addReads(reads: ReaderReads, book: BibleBook, indices: number[]): ReaderReads {
  const chapters = { ...reads[book.id] };
  for (const index of indices) {
    const { chapter, verse } = verseAt(book, index);
    const before = chapters[chapter] ?? [];
    chapters[chapter] = Array.from({ length: Math.max(before.length, verse) }, (_, i) => (before[i] ?? 0) + (i === verse - 1 ? 1 : 0));
  }
  return { ...reads, [book.id]: chapters };
}

/** The verses the reader can read in rounds, by reference ("Genesis 1:1"), and what the reading screen needs to ask them. */
export interface ReaderBank {
  verses: Map<string, PhraseVerse>;
  words: Lesson['words'];
  known: Lesson['known'];
}

/** Every verse that's ready to read, with its English a word at a time: the reading practices', and `passages`, the ones only the reader reads (src/data/readerPassages.ts). */
export function readerBank(lessons: Lesson[], passages: PhraseVerse[] = []): ReaderBank {
  const reading = lessons.filter((l) => l.rounds?.phrases);
  const words = new Map([...passages.flatMap((v) => v.verse.words.map(({ item }) => item)), ...reading.flatMap((l) => l.words)].map((w) => [w.word, w]));
  return {
    verses: new Map([...reading.flatMap((l) => l.rounds!.phrases!), ...passages].map((v) => [v.ref, v])),
    words: [...words.values()],
    known: reading.at(-1)?.known ?? [],
  };
}

/** A verse's reference: "Genesis 1:1". */
export function verseRef(book: BibleBook, index: number): string {
  const { chapter, verse } = verseAt(book, index);
  return `${book.refName} ${chapter}:${verse}`;
}

/** How many times each verse of a book has been read, in order: in the reader, and in the reading practices, whose rounds say which verses they read. */
export function bookReads(book: BibleBook, reads: ReaderReads, lessons: Lesson[], practice: PracticeProgress): number[] {
  const saved = reads[book.id] ?? {};
  const out = book.chapters.flatMap((verses, c) => Array.from({ length: verses }, (_, v) => count(saved[c + 1]?.[v])));
  const at = new Map<string, number>();
  for (const lesson of lessons) {
    const bank = lesson.rounds?.phrases;
    const rounds = practice[lesson.id]?.rounds ?? 0;
    if (!bank || rounds === 0) continue;
    const times = versesReadTimes(bank, rounds, lesson.rounds?.passage?.ramp);
    if (at.size === 0) out.forEach((_, i) => at.set(verseRef(book, i), i));
    bank.forEach((verse, i) => {
      const index = at.get(verse.ref);
      if (index !== undefined) out[index] += times[i];
    });
  }
  return out;
}

/** How far along a section is. */
export interface SectionProgress {
  /** How many times all of it has been read. */
  reads: number;
  /** 0 to 4 (stageOf). */
  stage: number;
  /** How many of its verses have been read once more than that: how far through it this time is. 0 when it isn't in progress. */
  through: number;
}

export function sectionProgress(section: BibleSection, bookReads: number[]): SectionProgress {
  const own = bookReads.slice(section.from, section.from + section.length);
  const reads = Math.min(...own);
  return { reads, stage: stageOf(reads), through: own.filter((n) => n > reads).length };
}

/**
 * The bar on a section's tile, part-way through a read; null otherwise. `before`
 * is the blue of the whole bar, for how many times it's been read through, and
 * `now` the one over the verses read again, for one more (readStep, as in the
 * section's gutter). They're the same between steps, as on a fifth read.
 */
export function sectionBar({ reads, through }: SectionProgress, length: number): { before: number; now: number; percent: number } | null {
  if (through === 0) return null;
  return { before: readStep(reads), now: readStep(reads + 1), percent: (100 * through) / length };
}

/** The runs of verses still to read to have read all of a section once more, as indices in the book. */
function leftToRead(section: BibleSection, bookReads: number[]): number[][] {
  const { reads } = sectionProgress(section, bookReads);
  const runs: number[][] = [];
  for (let i = section.from; i < section.from + section.length; i++) {
    if (bookReads[i] > reads) continue;
    if (runs.at(-1)?.at(-1) === i - 1) runs.at(-1)!.push(i);
    else runs.push([i]);
  }
  return runs;
}

/** The verses the section's next round reads: the next few not read yet this time through, in a row. */
export function nextRound(section: BibleSection, bookReads: number[]): number[] {
  const run = leftToRead(section, bookReads)[0];
  return run.slice(0, roundSizes(run.length, [])[0]);
}

/** Whether a section can be read in rounds: every one of its verses is ready. */
export function isPrepared(book: BibleBook, section: BibleSection, bank: ReaderBank): boolean {
  for (let i = section.from; i < section.from + section.length; i++) if (!bank.verses.has(verseRef(book, i))) return false;
  return true;
}

/**
 * The section to read next, of a book's: one in progress, or else the one read
 * the fewest times, the first of them in the text. Only sections that can be
 * read in rounds; undefined with none.
 */
export function nextSection(book: BibleBook, sections: BibleSection[], bookReads: number[], bank: ReaderBank): BibleSection | undefined {
  const ready = sections.filter((s) => isPrepared(book, s, bank)).map((section) => ({ section, ...sectionProgress(section, bookReads) }));
  const started = ready.find((s) => s.through > 0);
  if (started) return started.section;
  const fewest = Math.min(...ready.map((s) => s.reads));
  return ready.find((s) => s.reads === fewest)?.section;
}

/** How much of a book has been read at least once, as a whole percent. 0 and 100 mean none of it and all of it. */
export function bookPercent(bookReads: number[]): number {
  const read = bookReads.filter((n) => n > 0).length;
  if (read === 0 || read === bookReads.length) return read === 0 ? 0 : 100;
  return Math.min(99, Math.max(1, Math.round((100 * read) / bookReads.length)));
}

/** Verses read in the reader, counting a verse again each time (the reading practices' own are in readingTogether). */
export const readerVerses = (reads: ReaderReads): number =>
  Object.values(reads).reduce((n, chapters) => n + Object.values(chapters).flat().reduce((m, c) => m + c, 0), 0);

/** Verses in a row as shown, without the book: "4:12–16", "2:4–3:24", "3:16". */
export function rangeRef(book: BibleBook, from: number, length: number): string {
  const a = verseAt(book, from);
  const b = verseAt(book, from + length - 1);
  const start = `${a.chapter}:${a.verse}`;
  if (length === 1) return start;
  return a.chapter === b.chapter ? `${start}–${b.verse}` : `${start}–${b.chapter}:${b.verse}`;
}

/** Verses in a row with the chapter at both ends, where it's said on its own: "1:16–1:20". */
export function spanRef(book: BibleBook, from: number, length: number): string {
  const end = rangeRef(book, from + length - 1, 1);
  return length === 1 ? end : `${rangeRef(book, from, 1)}–${end}`;
}

/** A section's address: the chapter and verse it starts at, "2-4". */
export function sectionSlug(book: BibleBook, section: BibleSection): string {
  const { chapter, verse } = verseAt(book, section.from);
  return `${chapter}-${verse}`;
}

/** The section an address names: the one its verse is in, so an address still works after a book is divided another way. */
export function sectionBySlug(book: BibleBook, sections: BibleSection[], slug: string): BibleSection | undefined {
  const match = /^(\d+)-(\d+)$/.exec(slug);
  const index = match && verseIndex(book, Number(match[1]), Number(match[2]));
  return index === null ? undefined : sections.find((s) => index >= s.from && index < s.from + s.length);
}

/** A round's verses, ready to read. */
export const roundVerses = (book: BibleBook, indices: number[], bank: ReaderBank): PhraseVerse[] =>
  indices.map((i) => {
    const verse = bank.verses.get(verseRef(book, i));
    if (!verse) throw new Error(`${verseRef(book, i)} isn't ready to read`);
    return verse;
  });

/** What a round of the reader is logged under (Session.lessonId): the reader and the book. */
export const readerSessionId = (book: BibleBook) => `${READER_ID}/${book.id}`;

/** The book someone's on: the one their last round was in, or the first. */
export function currentBook(books: BibleBook[], sessions: SessionLog): BibleBook {
  const ids = new Map(books.filter((b) => b.open).map((b) => [readerSessionId(b), b]));
  let last: { at: number; book: BibleBook } | null = null;
  for (const s of Object.values(sessions)) {
    const book = ids.get(s.lessonId);
    if (book && (!last || s.at > last.at)) last = { at: s.at, book };
  }
  return last?.book ?? books[0];
}

/** A rectangle of a book's wall (wallOf). */
export interface WallRect {
  x: number;
  y: number;
  width: number;
  /** The colour it's filled with: a stage, 0 for not read. */
  stage: number;
}

/**
 * A book drawn as its sections, each a rectangle as wide as the section is
 * long, in rows from the right, like the text. A section being read for the
 * first time is in two: what's read of it, then the rest. `now` is the box of
 * the section `mark`.
 */
export function wallOf(
  sections: BibleSection[],
  bookReads: number[],
  { width, unit, min, height, gap, mark }: { width: number; /** How wide a verse is. */ unit: number; min: number; height: number; gap: number; mark?: BibleSection },
): { rects: WallRect[]; height: number; now: { x: number; y: number; width: number } | null } {
  const rects: WallRect[] = [];
  let now: { x: number; y: number; width: number } | null = null;
  let right = width;
  let y = 0;
  for (const section of sections) {
    const w = Math.min(width, Math.max(min, section.length * unit));
    if (right < width && right - w < 0) {
      right = width;
      y += height + gap;
    }
    const { reads, stage, through } = sectionProgress(section, bookReads);
    const read = reads === 0 ? (w * through) / section.length : 0;
    if (read > 0) rects.push({ x: right - read, y, width: read, stage: 1 });
    rects.push({ x: right - w, y, width: w - read, stage });
    if (section === mark) now = { x: right - w, y, width: w };
    right -= w + gap;
  }
  return { rects, height: y + height, now };
}
