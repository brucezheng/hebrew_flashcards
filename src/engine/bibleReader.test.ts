import { describe, expect, it } from 'vitest';
import { courseLetters, vowels } from '../data/alphabet';
import { BIBLE_BOOKS } from '../data/bibleBooks';
import { partsOf, sectionsOf } from '../data/bibleSections';
import { loadBookText } from '../data/bibleText';
import { course } from '../data/course';
import { readerPassages } from '../data/readerPassages';
import verseTimes from '../data/verseTimes.json';
import {
  addReads,
  bookPercent,
  bookReads,
  currentBook,
  isPrepared,
  mergeReads,
  missingReads,
  nextRound,
  nextSection,
  parseReads,
  rangeRef,
  readerBank,
  readerVerses,
  readStep,
  READER_REQUIRES,
  roundVerses,
  sectionBar,
  sectionBySlug,
  sectionProgress,
  sectionSlug,
  spanRef,
  stageOf,
  verseAt,
  verseIndex,
  verseRef,
  wallOf,
} from './bibleReader';
import { nfc } from './hebrew';
import { buildCourse, lessonsIn } from './lessons';
import { verseText } from './phraseReading';
import { hasProgress, localChanges, mergeRemote, parseRemote } from './sync';
import { emptyState, type SavedState } from './storage';

const lessons = lessonsIn(buildCourse(course, courseLetters, vowels));
const practiced = readerBank(lessons);
const bank = readerBank(lessons, readerPassages());
const bookOf = (id: string) => BIBLE_BOOKS.find((b) => b.id === id)!;
const genesis = bookOf('genesis');
const psalms = bookOf('psalms');
const total = (chapters: number[]) => chapters.reduce((n, c) => n + c, 0);
const times = new Map(Object.entries(verseTimes as Record<string, number[]>).map(([verse, starts]) => [nfc(verse), starts]));
const none = genesis.chapters.flatMap((n) => Array<number>(n).fill(0));

describe('the books and how they are divided', () => {
  it('has all 24, in the Hebrew order', () => {
    expect(BIBLE_BOOKS).toHaveLength(24);
    expect(['torah', 'neviim', 'ketuvim'].map((g) => BIBLE_BOOKS.filter((b) => b.group === g).length)).toEqual([5, 8, 11]);
    expect(total(genesis.chapters)).toBe(1533);
    expect(total(psalms.chapters)).toBe(2527);
  });

  it('puts every verse of every book in exactly one section', () => {
    for (const book of BIBLE_BOOKS) {
      let at = 0;
      for (const s of sectionsOf(book.id)) {
        expect(s.from, book.name).toBe(at);
        expect(s.length, book.name).toBeGreaterThan(0);
        at += s.length;
      }
      expect(at, book.name).toBe(total(book.chapters));
    }
  });

  it('divides Genesis into 57 units in four parts', () => {
    expect(partsOf('genesis').map((p) => p.sections.length)).toEqual([10, 17, 15, 15]);
    const refs = sectionsOf('genesis').map((s) => rangeRef(genesis, s.from, s.length));
    expect(refs.slice(0, 3)).toEqual(['1:1–2:3', '2:4–3:24', '4:1–26']);
    // Numbered as the Hebrew text does: these are 31:1–55, 32:1–21 and 32:22–32 in English Bibles.
    expect(refs.slice(34, 37)).toEqual(['31:1–32:1', '32:2–22', '32:23–33']);
    expect(refs.at(-1)).toBe('50:15–26');
  });

  it('makes a psalm a section, and cuts up the long ones', () => {
    const of = (n: number) => sectionsOf('psalms').filter((s) => s.title === `Psalm ${n}`);
    expect(of(1)).toMatchObject([{ from: 0, length: 6 }]);
    expect(of(1)[0].piece).toBeUndefined();
    expect(of(119).map((s) => s.length)).toEqual(Array(22).fill(8));
    expect(of(119)[21].piece).toEqual({ n: 22, of: 22 });
    expect(Math.max(...sectionsOf('psalms').map((s) => s.length))).toBeLessThanOrEqual(28);
  });

  it('has the text of the open books, the same as the reading practices write it', async () => {
    for (const book of BIBLE_BOOKS.filter((b) => b.open)) {
      const text = await loadBookText(book.id);
      expect(text.map((c) => c.length)).toEqual(book.chapters);
      text.flat().forEach((he, i) => {
        const ready = bank.verses.get(verseRef(book, i));
        if (ready) expect(he, verseRef(book, i)).toBe(verseText(ready.verse));
      });
    }
  });
});

describe('verses, references and addresses', () => {
  it('goes from an index to a verse and back', () => {
    expect(verseAt(genesis, 0)).toEqual({ chapter: 1, verse: 1 });
    expect(verseAt(genesis, 31)).toEqual({ chapter: 2, verse: 1 });
    expect(verseIndex(genesis, 2, 1)).toBe(31);
    expect(verseIndex(genesis, 2, 26)).toBeNull();
    expect(verseIndex(genesis, 51, 1)).toBeNull();
    expect(verseRef(psalms, 6)).toBe('Psalm 2:1');
  });

  it('writes a range the short way', () => {
    expect(rangeRef(genesis, 0, 1)).toBe('1:1');
    expect(rangeRef(genesis, 0, 5)).toBe('1:1–5');
    expect(rangeRef(genesis, 0, 34)).toBe('1:1–2:3');
    // With the chapter at both ends, where it's said on its own.
    expect(spanRef(genesis, 15, 5)).toBe('1:16–1:20');
    expect(spanRef(genesis, 30, 4)).toBe('1:31–2:3');
    expect(spanRef(genesis, 0, 1)).toBe('1:1');
  });

  it('finds a section by any verse in it, so an address outlives how the book is divided', () => {
    const eden = sectionsOf('genesis')[1];
    expect(sectionSlug(genesis, eden)).toBe('2-4');
    expect(sectionBySlug(genesis, sectionsOf('genesis'), '2-4')).toBe(eden);
    expect(sectionBySlug(genesis, sectionsOf('genesis'), '3-16')).toBe(eden);
    for (const bad of ['', '2', '2-99', '99-1', 'eden', '0-0']) expect(sectionBySlug(genesis, sectionsOf('genesis'), bad)).toBeUndefined();
  });
});

describe('reads', () => {
  const creation = sectionsOf('genesis')[0];
  const read = (indices: number[], from = none) => from.map((n, i) => n + (indices.includes(i) ? 1 : 0));

  it('reaches each stage at 1, 3, 7 and 14', () => {
    expect([0, 1, 2, 3, 6, 7, 13, 14, 50].map(stageOf)).toEqual([0, 1, 1, 2, 2, 3, 3, 4, 4]);
  });

  it('deepens a verse’s blue at 1, 2, 3, 7 and 14', () => {
    expect([0, 1, 2, 3, 6, 7, 13, 14, 50].map(readStep)).toEqual([0, 1, 2, 3, 3, 4, 4, 5, 5]);
  });

  it('reads a section a few verses at a time, then starts it again', () => {
    let reads = none;
    const rounds: number[] = [];
    while (sectionProgress(creation, reads).reads === 0) {
      const next = nextRound(creation, reads);
      rounds.push(next.length);
      reads = read(next, reads);
    }
    expect(rounds).toEqual([5, 5, 5, 5, 5, 5, 4]);
    expect(sectionProgress(creation, reads)).toEqual({ reads: 1, stage: 1, through: 0 });
    expect(nextRound(creation, reads)).toEqual([0, 1, 2, 3, 4]);
    // Only that section.
    expect(sectionProgress(sectionsOf('genesis')[1], reads).reads).toBe(0);
  });

  it('counts how far through a section this time is', () => {
    const reads = read([0, 1, 2, 3, 4]);
    expect(sectionProgress(creation, reads)).toEqual({ reads: 0, stage: 0, through: 5 });
    expect(nextRound(creation, reads)).toEqual([5, 6, 7, 8, 9]);
  });

  it('has a bar part-way through a read, which keeps what was read before', () => {
    const bar = (times: number, again: number) => sectionBar(sectionProgress(creation, none.map((_, i) => times + (i < again ? 1 : 0))), creation.length);
    expect(bar(0, 17)).toEqual({ before: 0, now: 1, percent: 50 });
    expect(bar(1, 17)).toEqual({ before: 1, now: 2, percent: 50 });
    expect(bar(2, 17)).toEqual({ before: 2, now: 3, percent: 50 });
    // Between steps only the mark moves.
    expect(bar(3, 17)).toEqual({ before: 3, now: 3, percent: 50 });
    expect(bar(6, 17)).toEqual({ before: 3, now: 4, percent: 50 });
    expect(bar(20, 17)).toEqual({ before: 5, now: 5, percent: 50 });
    for (const times of [0, 1, 9]) expect(bar(times, 0)).toBeNull();
  });

  it('carries on around verses already read, as when a book is divided another way', () => {
    const reads = read([2, 3]);
    expect(nextRound(creation, reads)).toEqual([0, 1]);
    expect(nextRound(creation, read([0, 1], reads))).toEqual([4, 5, 6, 7, 8]);
  });

  it('saves a count per verse, and adds up both devices by the higher one', () => {
    const a = addReads({}, genesis, [0, 1, 31]);
    expect(a).toEqual({ genesis: { 1: [1, 1], 2: [1] } });
    const b = addReads(addReads({}, genesis, [1]), genesis, [1, 2]);
    expect(b).toEqual({ genesis: { 1: [0, 2, 1] } });
    expect(mergeReads(a, b)).toEqual({ genesis: { 1: [1, 2, 1], 2: [1] } });
    expect(mergeReads(a, {})).toBe(a);
    expect(missingReads(a, a)).toBeNull();
    expect(missingReads(a, b)).toEqual({ genesis: { 1: [1, 1], 2: [1] } });
    expect(readerVerses(b)).toBe(3);
  });

  it('loads whatever was saved, dropping what is not a count', () => {
    for (const bad of [undefined, null, 'x', 3, [], { genesis: null }, { genesis: { one: [1] } }, { genesis: { 1: 'x' } }]) expect(parseReads(bad)).toEqual({});
    expect(parseReads({ genesis: { 1: [1, null, -2, 'x', 2.5] } })).toEqual({ genesis: { 1: [1, 0, 0, 0, 2] } });
    expect(bookReads(genesis, parseReads({ genesis: { 99: [1] } }), [], {})).toEqual(none);
  });

  it('syncs', () => {
    const state = (reader: SavedState['reader']): SavedState => ({ ...emptyState(), reader });
    const mine = state({ genesis: { 1: [1] } });
    const remote = parseRemote({ reader: { genesis: { 1: [0, 1] } } });
    expect(mergeRemote(mine, remote).reader).toEqual({ genesis: { 1: [1, 1] } });
    expect(localChanges(mine, remote)).toEqual({ reader: { genesis: { 1: [1] } } });
    expect(mergeRemote(mine, parseRemote({}))).toBe(mine);
    expect(localChanges(mine, parseRemote({ reader: mine.reader }))).toBeNull();
    // Reads alone are progress to keep for an account that signs out before they've synced.
    expect(hasProgress(mine)).toBe(true);
    expect(hasProgress(state({}))).toBe(false);
  });
});

describe('reads from the reading practices', () => {
  const rounds = (id: string, n: number) => ({ [id]: { rounds: n, missed: [], updatedAt: 1 } });
  const creation = sectionsOf('genesis')[0];

  it('count in the reader too', () => {
    const toComplete = (id: string) => lessons.find((l) => l.id === id)!.rounds!.toComplete;
    const at = (n: number) => sectionProgress(creation, bookReads(genesis, {}, lessons, rounds('reading-genesis-1', n)));
    expect(at(0)).toEqual({ reads: 0, stage: 0, through: 0 });
    expect(at(1)).toEqual({ reads: 0, stage: 0, through: 2 });
    expect(at(toComplete('reading-genesis-1'))).toEqual({ reads: 1, stage: 1, through: 0 });
    expect(at(toComplete('reading-genesis-1') + 1)).toEqual({ reads: 1, stage: 1, through: 5 });
    const read = bookReads(psalms, {}, lessons, rounds(READER_REQUIRES, toComplete(READER_REQUIRES)));
    expect(read.slice(0, 19)).toEqual([...Array(18).fill(1), 0]);
  });

  it('add to the reader’s own', () => {
    const reads = bookReads(genesis, addReads({}, genesis, [0]), lessons, rounds('reading-genesis-1', 1));
    expect(reads.slice(0, 3)).toEqual([2, 1, 0]);
  });
});

describe('what can be read', () => {
  it('can be followed a word at a time, in the Hebrew and in the English', () => {
    expect(bank.verses.size).toBeGreaterThan(50);
    for (const { ref, verse } of bank.verses.values()) {
      const starts = times.get(nfc(verseText(verse)));
      // A recording with a start for every word, in order. The reader's own verses may not have one yet: they're said a word at a time.
      if (practiced.verses.has(ref)) expect(starts, ref).toBeDefined();
      if (starts) {
        expect(starts.length, ref).toBe(verse.words.length);
        expect([...starts].sort((a, b) => a - b), ref).toEqual(starts);
      }
      // Its English says which word each piece is for.
      expect(verse.english.some((piece) => piece.word !== null), ref).toBe(true);
      for (const { word } of verse.english) if (word !== null) expect(verse.words[word], ref).toBeDefined();
    }
  });

  it('is the sections whose every verse is ready', () => {
    const ready = (id: string) => sectionsOf(id).filter((s) => isPrepared(bookOf(id), s, bank)).map((s) => s.title);
    expect(ready('genesis')).toEqual(['The Creation Narrative', 'The Eden Narrative', 'Cain, Abel, and the Line of Cain', 'From Adam to Noah']);
    expect(ready('psalms')).toEqual(['Psalm 1', 'Psalm 2']);
    expect(ready('exodus')).toEqual([]);
  });

  it('is more than the reading practices read, and leaves them as they are', () => {
    const words = new Map(bank.words.map((w) => [w.word, w]));
    for (const { ref, verse } of readerPassages()) {
      expect(practiced.verses.has(ref), ref).toBe(false);
      // A word that comes back after a miss is looked up here.
      for (const { item } of verse.words) expect(words.has(item.word), item.word).toBe(true);
    }
    for (const item of practiced.words) expect(words.get(item.word)).toBe(item);
  });

  it('is next when it is in progress, or else read the least', () => {
    const next = (reads: number[]) => nextSection(psalms, sectionsOf('psalms'), reads, bank)?.title;
    const reads = (first: number[], second: number[]) => [...first, ...second, ...Array(2527 - 18).fill(0)];
    expect(next(reads(Array(6).fill(0), Array(12).fill(0)))).toBe('Psalm 1');
    expect(next(reads(Array(6).fill(1), Array(12).fill(0)))).toBe('Psalm 2');
    expect(next(reads(Array(6).fill(1), Array(12).fill(1)))).toBe('Psalm 1');
    expect(next(reads(Array(6).fill(0), [1, ...Array(11).fill(0)]))).toBe('Psalm 2');
    expect(nextSection(bookOf('ruth'), sectionsOf('ruth'), Array(85).fill(0), bank)).toBeUndefined();
  });

  it('gives a round its verses', () => {
    expect(roundVerses(genesis, [0, 1], bank).map((v) => v.ref)).toEqual(['Genesis 1:1', 'Genesis 1:2']);
    expect(() => roundVerses(genesis, [200], bank)).toThrow();
  });
});

describe('bookPercent', () => {
  it('never says none or all until it is', () => {
    const of = (read: number) => bookPercent([...Array(read).fill(1), ...Array(1533 - read).fill(0)]);
    expect([0, 1, 34, 1532, 1533].map(of)).toEqual([0, 1, 2, 99, 100]);
  });
});

describe('currentBook', () => {
  it('is the book of the last round, or Genesis', () => {
    const session = (id: string, at: number, lessonId: string) => ({ [id]: { id, day: '2026-12-29', at, kind: 'round' as const, lessonId } });
    expect(currentBook(BIBLE_BOOKS, {}).id).toBe('genesis');
    expect(currentBook(BIBLE_BOOKS, { ...session('b', 2, 'bible-reader/psalms'), ...session('a', 1, 'bible-reader/genesis'), ...session('c', 3, 'welcome') }).id).toBe('psalms');
    expect(currentBook(BIBLE_BOOKS, session('a', 1, 'bible-reader/gone')).id).toBe('genesis');
  });
});

describe('wallOf', () => {
  const look = { width: 100, unit: 1, min: 5, height: 10, gap: 4 };

  it('goes from the right, a row at a time, each section as wide as it is long', () => {
    const sections = [40, 50, 2].reduce<{ book: string; title: string; from: number; length: number }[]>((all, length) => [...all, { book: 'x', title: '', length, from: all.reduce((n, s) => n + s.length, 0) }], []);
    const reads = [...Array(40).fill(3), ...Array(10).fill(1), ...Array(42).fill(0)];
    const wall = wallOf(sections, reads, { ...look, mark: sections[1] });
    expect(wall.rects).toEqual([
      { x: 60, y: 0, width: 40, stage: 2 },
      { x: 46, y: 0, width: 10, stage: 1 },
      { x: 6, y: 0, width: 40, stage: 0 },
      { x: 95, y: 14, width: 5, stage: 0 },
    ]);
    expect(wall).toMatchObject({ height: 24, now: { x: 6, y: 0, width: 50 } });
  });

  it('never draws outside its width', () => {
    for (const book of BIBLE_BOOKS) {
      const { rects } = wallOf(sectionsOf(book.id), Array(total(book.chapters)).fill(0), { ...look, width: 320 });
      expect(rects.every((r) => r.x > -0.001 && r.x + r.width < 320.001 && r.width > 0), book.name).toBe(true);
    }
  });
});
