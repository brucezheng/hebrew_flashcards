// The Hebrew of a book, for the Bible reader: its chapters, each its verses.
// Each book is loaded when it's first opened, not with the app. The files are
// written by scripts/bible-text.mjs.

export type BookText = string[][];

const LOADERS: Record<string, () => Promise<{ default: BookText }>> = {
  genesis: () => import('./bible/genesis.json'),
  psalms: () => import('./bible/psalms.json'),
};

const loaded = new Map<string, BookText>();

/** A book's text if it has been loaded already. */
export const bookText = (bookId: string): BookText | undefined => loaded.get(bookId);

export async function loadBookText(bookId: string): Promise<BookText> {
  const load = LOADERS[bookId];
  if (!load) throw new Error(`No text for ${bookId}`);
  const text = loaded.get(bookId) ?? (await load()).default;
  loaded.set(bookId, text);
  return text;
}
