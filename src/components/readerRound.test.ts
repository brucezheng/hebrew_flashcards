// A round of the Bible reader beside its text, as rendered: what the text and the
// panel show while a verse is typed, once it's checked and at the round's end, and
// what's asked when it's left part-way.

import { createElement, type ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { courseLetters, vowels } from '../data/alphabet';
import { BIBLE_BOOKS } from '../data/bibleBooks';
import { sectionsOf } from '../data/bibleSections';
import { course } from '../data/course';
import { readerPassages } from '../data/readerPassages';
import { nextRound, READER_REQUIRES, readerBank, roundVerses, sectionProgress } from '../engine/bibleReader';
import { buildCourse, lessonsIn } from '../engine/lessons';
import { MAQAF, type RoundPlace } from '../engine/phraseReading';
import { deriveStreak } from '../engine/streak';
import { LeaveRound } from './reader/LeaveRound';
import { ReaderRound, RoundEnd } from './reader/ReaderRound';
import { ReaderSection } from './reader/ReaderSection';
import type { Reader } from './reader/useReader';

const lessons = lessonsIn(buildCourse(course, courseLetters, vowels));
const bank = readerBank(lessons, readerPassages());
const book = BIBLE_BOOKS.find((b) => b.id === 'genesis')!;
const section = sectionsOf('genesis')[0];

/** A reader who has read the section's first `through` verses. */
function readerAt(through: number): Reader {
  const reads = Array.from({ length: book.chapters.reduce((n, c) => n + c, 0) }, (_, i) => (i < through ? 1 : 0));
  return { bank, current: book, readsOf: () => reads, nextIn: () => ({ section, verses: nextRound(section, reads) }) };
}

const words = (html: string) => html.replace(/<[^>]+>/g, ' ').replaceAll('&#x27;', "'").replace(/\s+/g, ' ').trim();
const html = (element: ReactElement) => renderToStaticMarkup(element);
const has = (page: string, testId: string) => page.includes(`data-testid="${testId}"`);
/** The number that's filled in. */
const filled = (page: string) => /data-testid="reader-up-next"[^>]*>(?:<[^>]+>)*([^<]*)</.exec(page)?.[1];

const reader = readerAt(15);
const indices = nextRound(section, reader.readsOf(book));
const passage = (place: RoundPlace | null, at = reader, saying: number | null = null) => html(createElement(ReaderSection, { book, section, slug: '1-1', part: 1, reader: at, beside: { indices, place, saying } }));

describe('a section before a round', () => {
  const page = html(createElement(ReaderSection, { book, section, slug: '1-1', part: 1, reader }));

  it('says where the next round reads from, and can be played', () => {
    expect(words(page)).toContain('Read from 1:16');
    expect(filled(page)).toBe('16');
    expect(has(page, 'reader-play')).toBe(true);
    expect(has(page, 'reader-now')).toBe(false);
  });
});

describe('the text beside a round', () => {
  it('shows the verse, the phrase and the word being typed, and nothing that gives them away', () => {
    const page = passage({ verse: 0, read: 0, words: [0, 1], word: 1 });
    expect(words(page)).toContain('Reading 1:16–20');
    expect(has(page, 'reader-phrase') && has(page, 'reader-typing')).toBe(true);
    expect(has(page, 'reader-play') || has(page, 'reader-read')).toBe(false);
    // Nothing to tap: the only way out of it is the link back.
    expect(page).not.toContain('<button');
    const verse = roundVerses(book, indices, bank)[0].verse;
    expect(words(page)).not.toContain(verse.words[1].item.translit);
  });

  it('tints all of a verse once it is checked, with no word to type', () => {
    const last = roundVerses(book, indices, bank)[0].verse.words.length - 1;
    const page = passage({ verse: 0, read: 1, words: [0, last], word: null });
    expect(has(page, 'reader-phrase')).toBe(true);
    expect(has(page, 'reader-typing')).toBe(false);
  });

  it('lights the word of a checked verse that is being said', () => {
    const verse = roundVerses(book, indices, bank)[0].verse;
    const place: RoundPlace = { verse: 0, read: 1, words: [0, verse.words.length - 1], word: null };
    const lit = (saying: number | null) => [...passage(place, reader, saying).matchAll(/class="saying"[^>]*>([^<]*)</g)].map((m) => m[1].replace(MAQAF, ''));
    expect(lit(2)).toEqual([verse.words[2].item.word]);
    expect(lit(null)).toEqual([]);
  });

  it('never fills in a number, which would move the text', () => {
    for (const place of [{ verse: 0, read: 0, words: [0, 1], word: 1 }, { verse: 3, read: 3, words: [0, 1], word: 0 }, null] as (RoundPlace | null)[]) expect(filled(passage(place))).toBeUndefined();
  });

  it('goes back to what it was once the round is done', () => {
    const page = passage(null, readerAt(20));
    expect(has(page, 'reader-now') || has(page, 'reader-phrase')).toBe(false);
    expect(has(page, 'reader-play')).toBe(true);
  });
});

const streak = deriveStreak({}, '2026-01-01');
const common = { book, section, reader, lesson: lessons.find((l) => l.id === READER_REQUIRES)!, together: { verses: 20, words: 200, letters: 800 }, streak, onNext: () => {}, whatsNext: () => createElement('div', { 'data-testid': 'whats-next' }) };

describe('a round', () => {
  afterEach(() => vi.unstubAllGlobals());
  const round = (wide: boolean) => {
    vi.stubGlobal('window', { innerWidth: wide ? 1280 : 820, matchMedia: () => ({ matches: wide }) });
    return html(createElement(ReaderRound, { ...common, slug: '1-1', part: 1, onRound: () => null, onExit: () => {}, onClose: () => {} }));
  };

  it('is in a panel beside the text on a computer, and has the page to itself elsewhere', () => {
    const wide = round(true);
    expect(has(wide, 'reader-split') && has(wide, 'reader-grip') && has(wide, 'reader-panel-close') && has(wide, 'reader-section')).toBe(true);
    expect(wide).toContain('--panel:520px');
    const narrow = round(false);
    expect(has(narrow, 'reader-split') || has(narrow, 'reader-grip') || has(narrow, 'reader-panel-close') || has(narrow, 'reader-section')).toBe(false);
    expect(has(narrow, 'phrase-place')).toBe(true);
  });

  it("doesn't ask about leaving until it's left", () => {
    expect(has(round(true), 'reader-leave')).toBe(false);
  });
});

describe("a round's end", () => {
  const end = (through: number, panel: boolean) => {
    const before = readerAt(through);
    const read = nextRound(section, before.readsOf(book));
    return html(
      createElement(RoundEnd, {
        ...common,
        reader: readerAt(through + read.length),
        indices: read,
        verses: roundVerses(book, read, bank),
        before: sectionProgress(section, before.readsOf(book)),
        done: { reading: { words: 60, letters: 240, ms: 120_000 }, rank: 1, streakUp: null },
        panel: panel ? 'close' : null,
      }),
    );
  };

  it('in the panel is what was read and the one way on', () => {
    const page = end(15, true);
    expect(words(page)).toMatch(/Bible reader · Genesis Round done You read Genesis 1:16–20\..*Continue reading at 1:21–25 Enter$/);
    expect(page.split('<button').length - 1).toBe(1);
    expect(has(page, 'whats-next') || has(page, 'reader-pick-another')).toBe(false);
  });

  it('with the page to itself has the map and what is next, as before', () => {
    const page = end(15, false);
    expect(has(page, 'whats-next') && has(page, 'reader-pick-another')).toBe(true);
    expect(has(page, 'reader-keep-on')).toBe(false);
  });

  it('says when that was the last of the section', () => {
    expect(words(end(30, true))).toContain('You read the whole section! You read Genesis 1:31–2:3.');
  });
});

describe('leaving a round part-way', () => {
  const ask = (verses: number) => words(html(createElement(LeaveRound, { place: 'Genesis 1:16–20', verses, onStay: () => {}, onExit: () => {} })));

  it('says what a round takes, with keeping on first', () => {
    expect(ask(5)).toBe("Are you sure you want to exit? You're partway through Genesis 1:16–20. A round counts once you've read all five verses. Keep reading Enter Exit");
  });

  it('reads right for a short round, and never as a failure', () => {
    expect(ask(2)).toContain('both');
    expect(ask(1)).not.toMatch(/\ball\b/);
    for (const n of [1, 2, 5]) expect(ask(n)).not.toMatch(/\b(lose|lost|fail|give up|quit|sorry)\b|[{}]/i);
  });
});
