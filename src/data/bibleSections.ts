// How each book of the Bible reader is divided into sections, and a book's
// sections into parts. This is the only place that knows: everything else asks
// sectionsOf and partsOf. Reads are saved by verse (src/engine/bibleReader.ts),
// so a book can be divided another way without losing any.
//
// - Genesis: the literary units below, in four parts.
// - Psalms: a psalm each, with a long one cut up, and Psalm 119 by its stanzas.
// - The rest, until they're divided by hand: the text's own paragraphs, with a
//   long one cut up. They have no titles, and only their lengths are drawn.

import type { BibleBook, BiblePart, BibleSection } from '../engine/bibleReader';
import { BIBLE_BOOKS } from './bibleBooks';
import shape from './bible/shape.json';

/**
 * Genesis's units, by the part they're in: the chapter and verse each starts at,
 * and its title. A unit runs up to where the next starts. The parts have no
 * names yet. Verses are numbered as the Hebrew text numbers them, which differs
 * from English Bibles in chapter 32: its 32:1 is their 31:55.
 */
const GENESIS: [start: string, title: string][][] = [
  [
    ['1:1', 'The Creation Narrative'],
    ['2:4', 'The Eden Narrative'],
    ['4:1', 'Cain, Abel, and the Line of Cain'],
    ['5:1', 'From Adam to Noah'],
    ['6:1', 'The Sons of God and the Spread of Evil'],
    ['6:9', 'The Flood and the Covenant with Noah'],
    ['9:18', "Noah's Garden and a Family Failure"],
    ['10:1', "The Division of Noah's Sons"],
    ['11:1', 'The Founding of Babylon'],
    ['11:10', 'From Shem to Abram'],
  ],
  [
    ['11:27', 'The Call of Abram'],
    ['12:10', 'Abram and Sarai in Egypt'],
    ['13:1', 'Abram and Lot Separate'],
    ['14:1', "The Rescue of Lot and Melchizedek's Blessing"],
    ['15:1', "God's Covenant with Abram"],
    ['16:1', 'Hagar and the Birth of Ishmael'],
    ['17:1', 'The Covenant of Circumcision'],
    ['18:1', "The Three Visitors and Abraham's Intercession"],
    ['19:1', "The Destruction of Sodom and Lot's Daughters"],
    ['20:1', 'Abraham and Sarah in Gerar'],
    ['21:1', 'The Birth of Isaac and the Exile of Hagar and Ishmael'],
    ['21:22', 'The Treaty at Beersheba'],
    ['22:1', 'The Binding of Isaac'],
    ['22:20', 'The Family of Nahor'],
    ['23:1', 'The Death and Burial of Sarah'],
    ['24:1', 'A Wife for Isaac'],
    ['25:1', 'The Death of Abraham and the Line of Ishmael'],
  ],
  [
    ['25:19', 'The Birth of Jacob and Esau and the Sale of the Birthright'],
    ['26:1', 'Isaac Among the Philistines'],
    ['26:34', 'The Stolen Blessing'],
    ['28:10', "Jacob's Dream at Bethel"],
    ['29:1', 'Jacob Marries Leah and Rachel'],
    ['29:31', "The Birth of Jacob's Children"],
    ['30:25', "Jacob's Flocks Increase"],
    ['31:1', 'The Flight from Laban'],
    ['32:2', 'Jacob Prepares to Meet Esau'],
    ['32:23', 'Jacob Wrestles at Peniel'],
    ['33:1', 'Jacob and Esau Reconcile'],
    ['33:18', 'Dinah and the Violence at Shechem'],
    ['35:1', 'The Return to Bethel'],
    ['35:16', 'The Deaths of Rachel and Isaac'],
    ['36:1', 'The Line of Esau'],
  ],
  [
    ['37:2', "Joseph's Dreams and His Brothers' Betrayal"],
    ['38:1', 'Judah and Tamar'],
    ['39:1', "Joseph in Potiphar's House"],
    ['40:1', 'The Dreams of the Cupbearer and Baker'],
    ['41:1', "Pharaoh's Dreams and Joseph's Rise"],
    ['42:1', "The Brothers' First Journey to Egypt"],
    ['43:1', 'The Second Journey, with Benjamin'],
    ['44:1', "The Silver Cup and Judah's Plea"],
    ['45:1', 'Joseph Reveals Himself'],
    ['46:1', "Jacob's Family Settles in Egypt"],
    ['47:12', 'Joseph and the Famine'],
    ['47:28', 'Jacob Blesses Ephraim and Manasseh'],
    ['49:1', "Jacob's Words over His Twelve Sons"],
    ['49:29', 'The Death and Burial of Jacob'],
    ['50:15', "Joseph's Reassurance and Death"],
  ],
];

/** A psalm longer than this is cut up, into pieces of about PIECE verses. */
const LONG = 28;
const PIECE = 24;
/** Psalm 119 has a stanza of eight verses for each letter of the alphabet. */
const STANZAS = { psalm: 119, verses: 8 };

const verseCount = (book: BibleBook) => book.chapters.reduce((n, c) => n + c, 0);

/** Where chapter:verse is, counted from the start of the book. */
function indexOf(book: BibleBook, at: string): number {
  const [chapter, verse] = at.split(':').map(Number);
  if (!(verse >= 1 && verse <= book.chapters[chapter - 1])) throw new Error(`${book.name} has no ${at}`);
  return book.chapters.slice(0, chapter - 1).reduce((n, c) => n + c, 0) + verse - 1;
}

/** `length` verses from `from` on, in pieces of about PIECE verses, as even as they come. */
function pieces(from: number, length: number, count = length > LONG ? Math.ceil(length / PIECE) : 1): { from: number; length: number }[] {
  const cut = (i: number) => Math.round((i * length) / count);
  return Array.from({ length: count }, (_, i) => ({ from: from + cut(i), length: cut(i + 1) - cut(i) }));
}

function divideGenesis(book: BibleBook): BiblePart[] {
  const starts = GENESIS.flat().map(([start]) => indexOf(book, start));
  let unit = 0;
  return GENESIS.map((units) => ({
    sections: units.map(([, title]): BibleSection => {
      const from = starts[unit++];
      return { book: book.id, title, from, length: (starts[unit] ?? verseCount(book)) - from };
    }),
  }));
}

function dividePsalms(book: BibleBook): BiblePart[] {
  let from = 0;
  const sections = book.chapters.flatMap((length, i) => {
    const psalm = i + 1;
    const cut = pieces(from, length, psalm === STANZAS.psalm ? length / STANZAS.verses : undefined);
    from += length;
    return cut.map((piece, k): BibleSection => ({
      book: book.id,
      title: `Psalm ${psalm}`,
      ...(cut.length > 1 ? { piece: { n: k + 1, of: cut.length } } : {}),
      ...piece,
    }));
  });
  return [{ sections }];
}

function divideByParagraphs(book: BibleBook): BiblePart[] {
  let from = 0;
  const sections = shape[book.id as keyof typeof shape].paragraphs.flatMap((end) => {
    const cut = pieces(from, end + 1 - from);
    from = end + 1;
    return cut.map((piece): BibleSection => ({ book: book.id, title: '', ...piece }));
  });
  return [{ sections }];
}

const DIVIDE: Record<string, (book: BibleBook) => BiblePart[]> = { genesis: divideGenesis, psalms: dividePsalms };

const divided = new Map<string, BiblePart[]>();

/** A book's parts, in order, each with its sections. A book that isn't in parts is one. */
export function partsOf(bookId: string): BiblePart[] {
  let parts = divided.get(bookId);
  if (!parts) {
    const book = BIBLE_BOOKS.find((b) => b.id === bookId);
    if (!book) throw new Error(`No book ${bookId}`);
    parts = (DIVIDE[bookId] ?? divideByParagraphs)(book);
    divided.set(bookId, parts);
  }
  return parts;
}

/** Every section of a book, in order: each verse is in exactly one. */
export const sectionsOf = (bookId: string): BibleSection[] => partsOf(bookId).flatMap((p) => p.sections);
