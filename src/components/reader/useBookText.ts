import { useEffect, useState } from 'react';
import { bookText, loadBookText } from '../../data/bibleText';
import type { BibleBook } from '../../engine/bibleReader';

/** A book's verses, in order: loaded the first time the book is opened. */
export function useBookText(book: BibleBook): { verses?: string[]; failed: boolean } {
  const [state, setState] = useState<{ id: string; verses?: string[]; failed: boolean }>(() => ({ id: book.id, verses: bookText(book.id)?.flat(), failed: false }));
  const here = state.id === book.id ? state : { verses: undefined, failed: false };
  const ready = here.verses !== undefined;
  useEffect(() => {
    if (ready) return;
    let left = false;
    loadBookText(book.id).then(
      (text) => !left && setState({ id: book.id, verses: text.flat(), failed: false }),
      () => !left && setState({ id: book.id, failed: true }),
    );
    return () => void (left = true);
  }, [book, ready]);
  return here;
}
