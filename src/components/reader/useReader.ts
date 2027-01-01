// What the Bible reader's screens share: the verses that can be read, how many
// times each verse of a book has been read, and the book someone's on.

import { useMemo } from 'react';
import { BIBLE_BOOKS } from '../../data/bibleBooks';
import { sectionsOf } from '../../data/bibleSections';
import { readerPassages } from '../../data/readerPassages';
import { bookReads, currentBook, nextRound, nextSection, readerBank, type BibleBook, type BibleSection, type ReaderBank } from '../../engine/bibleReader';
import type { Lesson } from '../../engine/lessons';
import type { SavedState } from '../../engine/storage';

export interface Reader {
  bank: ReaderBank;
  /** The book someone's on. */
  current: BibleBook;
  /** How many times each verse of a book has been read, in order. */
  readsOf: (book: BibleBook) => number[];
  /** The section to read next in a book, and the verses its next round reads. */
  nextIn: (book: BibleBook) => { section: BibleSection; verses: number[] } | null;
}

export function useReader(lessons: Lesson[], { reader, practice, sessions }: SavedState): Reader {
  const bank = useMemo(() => readerBank(lessons, readerPassages()), [lessons]);
  const current = useMemo(() => currentBook(BIBLE_BOOKS, sessions), [sessions]);
  return useMemo(() => {
    const counted = new Map<string, number[]>();
    const readsOf = (book: BibleBook) => {
      let reads = counted.get(book.id);
      if (!reads) counted.set(book.id, (reads = bookReads(book, reader, lessons, practice)));
      return reads;
    };
    const nextIn = (book: BibleBook) => {
      const section = nextSection(book, sectionsOf(book.id), readsOf(book), bank);
      return section ? { section, verses: nextRound(section, readsOf(book)) } : null;
    };
    return { bank, current, readsOf, nextIn };
  }, [bank, current, lessons, reader, practice]);
}
