// What's next, at the end of a lesson, a round of practice, or something in
// Vocab: up to two cards. The first is the next step in the course; the second
// is something to practice. Each is the first that fits, reading down:
//
//   First card    the next round of the practice they just did, until it's complete
//                 the unfinished lesson Home shows (nextLesson), which can be a practice
//                 the next verses in the Bible reader, once it's open
//   Second card   today's verse, then words ready for review, then a collected word's lesson (Vocab)
//                 the next verses in the Bible reader, once it's open
//                 the next verses of a reading practice they've unlocked and not finished reading
//                 the furthest practice they've done a round of
//
// The second skips what they just did and what the first card shows. With every
// lesson finished the Bible reader is the next step. Once it's open the reading
// practices that led to it aren't suggested: what they read is in the reader.
// It never says anything about how they did, or suggests something because of it.

import { nextLesson, unlockedPractices, type Lesson } from './lessons';
import { phraseRound, versesRead, type PhraseVerse } from './phraseReading';

/** Something to do in Vocab, as its card says it. Vocab writes these itself (src/vocab/next.ts), so the app without Vocab has none of its words. */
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
  /** The lesson or practice they just finished. What Vocab offers already leaves out what was just done there. */
  just?: string;
  vocab?: VocabNext;
  /** Whether the Bible reader is open, with something to read. */
  reader?: boolean;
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

/** The cards to show, in order: two at most. */
export function whatsNext({ all, completed, rounds, lockOf, just, vocab = [], reader = false }: Learner): NextUp[] {
  const did = all.find((l) => l.id === just);
  const step = nextLesson(all, completed, lockOf);
  const first: NextUp | undefined =
    did?.rounds && !completed[did.id]
      ? { kind: 'round', lesson: did, left: Math.max(1, did.rounds.toComplete - rounds(did)) }
      : step
        ? { kind: 'lesson', lesson: step }
        : reader
          ? { kind: 'reader' }
          : undefined;

  const taken = (l: Lesson) => l === did || (l === step && first?.kind === 'lesson');
  const practices = unlockedPractices(all, completed, rounds, lockOf).filter((l) => !taken(l) && !(reader && l.rounds?.phrases));
  const reading = practices.filter((l) => nextVerses(l, rounds(l)).length > 0);
  // The furthest one first; any others only come up once every lesson is finished.
  const done = practices.filter((l) => rounds(l) > 0 && !reading.includes(l)).reverse();
  const rest: NextUp[] = [
    ...vocab.map((card): NextUp => ({ kind: 'vocab', card })),
    ...(reader && first?.kind !== 'reader' ? [{ kind: 'reader' } as const] : []),
    ...[...reading, ...done].map((lesson): NextUp => ({ kind: 'practice', lesson })),
  ];
  return [...(first ? [first] : []), ...rest].slice(0, 2);
}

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
