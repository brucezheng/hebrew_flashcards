// What's next, at the end of a lesson, a round of practice, or something in
// Vocab: up to two cards, one for the course and one to practice.
//
//   Course card     the next round of the practice they just did, until it's complete
//                   the unfinished lesson Home shows (nextLesson), which can be a practice
//                   none, once every lesson is finished
//   Practice card   the first of these there is:
//                   today's verse, words ready for review, a collected word's lesson (Vocab)
//                   the next verses in the Bible reader, once it's open
//                   the newest practice they've unlocked, or the one before it when that's the course card
//
// The practice card comes first until they've done today's practice: nothing
// left in Vocab, and a round of some practice (or of the Bible reader) today.
// Then the course card does. Words ready again, or a new day, turn it back.
// A lesson that welcomes them to the course (WELCOME_SECTION) comes before any of it.
//
// It never says anything about how they did, or suggests something because of it.

import { READER_ID } from './bibleReader';
import { nextLesson, unlockedPractices, type Lesson } from './lessons';
import { phraseRound, versesRead, type PhraseVerse } from './phraseReading';
import type { SessionLog } from './sessions';

/** Something to do in Vocab, as its card says it. Vocab writes these itself (src/vocab/next.ts), so the app's first load has none of its words. */
export interface VocabCard {
  /** Where it is, after /vocab/. */
  screen: string;
  label: string;
  title?: string;
  /** Instead of a title: the word it's about, its transliteration left out for someone who reads without. */
  word?: { hebrew: string; translit?: string };
  /** Hebrew words it has, under the title. */
  words?: string[];
  status?: string;
  /** What its button says. */
  go: string;
}

/** What there is to do in Vocab now, in the order it's suggested. */
export type VocabNext = VocabCard[];

export type NextUp =
  /** Another round of the practice they just did. `left`: how many complete it. */
  | { kind: 'round'; lesson: Lesson; left: number }
  /** The course's next step. */
  | { kind: 'lesson'; lesson: Lesson }
  /** A practice to come back to. */
  | { kind: 'practice'; lesson: Lesson }
  /** The next verses in the Bible reader. */
  | { kind: 'reader' }
  | { kind: 'vocab'; card: VocabCard };

export interface Learner {
  /** Every lesson, in course order. */
  all: Lesson[];
  completed: Record<string, unknown>;
  rounds: (lesson: Lesson) => number;
  lockOf: (lesson: Lesson) => Lesson | undefined;
  /** The lesson or practice they just finished. */
  just?: string;
  vocab?: VocabNext;
  /** Whether the Bible reader is open, with something to read. */
  reader?: boolean;
  /** Whether they've done a round of a practice today (practicedOn). */
  practiced?: boolean;
}

/**
 * The words ready for review, as Vocab's card for them, for the top of Home beside
 * the verse of the day. Home has its own card for the verse, so only the review.
 */
export const reviewCard = (vocab: VocabNext = []): VocabCard | undefined => vocab.find((c) => c.screen === 'review');

/** The verses a reading practice's next round reads, while there are ones it hasn't read yet; none otherwise, or for another practice. */
export function nextVerses(lesson: Lesson, rounds: number): PhraseVerse[] {
  const bank = lesson.rounds?.phrases;
  if (!bank) return [];
  const ramp = lesson.rounds?.passage?.ramp;
  return versesRead(bank, rounds, ramp).next ? phraseRound(bank, rounds, ramp) : [];
}

/** Whether a round of a practice, or of the Bible reader, was done on this day. Vocab's rounds aren't one: its reviews have their own place in What's next. */
export const practicedOn = (sessions: SessionLog, day: string): boolean =>
  Object.values(sessions).some((s) => s.day === day && s.kind === 'round' && !s.lessonId.startsWith('vocab-'));

/** The section that welcomes someone to the course (src/data/course.ts): while the next lesson is in it, that comes first. */
const WELCOME_SECTION = 'introduction';

/** The cards to show, in order: two at most. */
export function whatsNext({ all, completed, rounds, lockOf, just, vocab = [], reader = false, practiced = false }: Learner): NextUp[] {
  const did = all.find((l) => l.id === just);
  const step = nextLesson(all, completed, lockOf);
  const course: NextUp | undefined =
    did?.rounds && !completed[did.id]
      ? { kind: 'round', lesson: did, left: Math.max(1, did.rounds.toComplete - rounds(did)) }
      : step && { kind: 'lesson', lesson: step };

  const newest = unlockedPractices(all, completed, rounds, lockOf).filter((l) => l !== course?.lesson).at(-1);
  const practice: NextUp | undefined =
    vocab.length > 0 ? { kind: 'vocab', card: vocab[0] } : reader ? { kind: 'reader' } : newest && { kind: 'practice', lesson: newest };

  const welcoming = course?.kind === 'lesson' && course.lesson.section === WELCOME_SECTION;
  const courseFirst = welcoming || (practiced && vocab.length === 0);
  return (courseFirst ? [course, practice] : [practice, course]).filter((n) => n !== undefined);
}

/** Whether a card goes again at what was just done (`just`, a lesson's ID, or READER_ID for the Bible reader), so nothing else has to offer it. */
export const goesAgain = (next: NextUp, just: string | undefined): boolean =>
  next.kind === 'round' || (next.kind === 'practice' && next.lesson.id === just) || (next.kind === 'reader' && just === READER_ID);

/** Verses in a row, as one reference: Genesis 1:7–9, or Genesis 1:31–2:3 across chapters. */
export function refRange(verses: { ref: string }[]): string {
  const from = verses[0]?.ref ?? '';
  const to = verses.at(-1)?.ref ?? '';
  if (from === to) return from;
  const place = (ref: string) => /^(.*\s)(\d+):(\d+)$/.exec(ref);
  const [a, b] = [place(from), place(to)];
  if (!a || !b || a[1] !== b[1]) return `${from}–${to}`;
  return `${from}–${a[2] === b[2] ? b[3] : `${b[2]}:${b[3]}`}`;
}
