import { copy, copyDoc, copySections } from '../copy/content';
import { parseTrueFalse } from '../engine/quiz';
import { nfc } from '../engine/hebrew';
import type { Copy, Direction, LessonDef, LessonKind, LessonQuiz, SectionDef, WordBankEntry } from '../engine/types';
import { mergeWordBanks } from '../engine/words';
import { GENESIS_1 } from './genesis1';
import { GLOSSES } from './glosses';
import { PSALM_2 } from './psalm2';

// The course outline: which sections and lessons there are, and their order.
// Section numbers (0, 1, 1.1…) come from this order. The text is in Markdown:
//
//   src/content/sections/<id>.md   "# Title", then an optional description
//   src/content/lessons/<id>.md    "# Title", the first page, then "##" sections:
//                                    'reading' lessons: one more page per section
//                                      (no text before the first "##": that
//                                      section is page 1, with its heading),
//                                      except "## Quiz" sections: true/false
//                                      questions on the page just before, asked
//                                      before the next page (format in
//                                      src/engine/quiz.ts). Headings must differ,
//                                      so use "## Quiz: <page>" for several.
//                                    'letters' lessons: one section per letter
//                                      taught, headed by the letter, holding its tip
//                                    'review' lessons: no sections; they quiz the
//                                      section's earlier letters, or those from
//                                      the outline's `reviewFrom` on
//                                    'words' lessons: no sections; the words
//                                      come from the outline's `words` (single
//                                      letters, for a letters practice)
//                                  Any lesson: "## Complete", shown on the
//                                    "Lesson complete" screen (optional)
//
// A section with no lessons yet shows as "Coming soon".

interface LessonOrder {
  /** Completion is saved under this ID, so renaming it loses that lesson's progress (fine in alpha; see CLAUDE.md). Also the file name. */
  id: string;
  kind: LessonKind;
  /** 'words' lessons: the word bank, or single letters for a letters practice. */
  words?: WordBankEntry[];
  /** 'words' lessons: rounds to complete it (default ROUNDS_TO_COMPLETE). */
  roundsToComplete?: number;
  /** 'words' lessons: questions in a round (default WORDS_PER_SESSION). */
  roundSize?: number;
  /** An earlier lesson that has to be complete before this one opens (locked until then). */
  requires?: string;
  /** 'review' lessons: the earlier lesson in its section the review starts from (default: the section's first). */
  reviewFrom?: string;
  /** 'review' lessons: the ways it asks about a letter (default: all three, see Direction). */
  asks?: Direction[];
}

interface SectionOrder {
  /** Also the file name. */
  id: string;
  lessons?: LessonOrder[];
  sections?: SectionOrder[];
}

/** The words Sight Reading reads: Genesis 1 and Psalm 2 (Genesis 1 alone has no ס). */
const SIGHT_READING = mergeWordBanks(GENESIS_1, PSALM_2);

const OUTLINE: SectionOrder[] = [
  {
    id: 'introduction',
    lessons: [{ id: 'welcome', kind: 'reading' }],
  },
  {
    id: 'writing-system',
    sections: [
      {
        id: 'how-hebrew-works',
        lessons: [{ id: 'alphabets', kind: 'reading' }],
      },
      {
        id: 'letters',
        lessons: [
          { id: 'letters-intro', kind: 'reading' },
          { id: 'alphabet-1', kind: 'letters' },
          { id: 'alphabet-2', kind: 'letters' },
          { id: 'alphabet-review-alef-het', kind: 'review' },
          { id: 'alphabet-3', kind: 'letters' },
          { id: 'alphabet-4', kind: 'letters' },
          { id: 'alphabet-review-tet-pe', kind: 'review', reviewFrom: 'alphabet-3' },
          { id: 'alphabet-5', kind: 'letters' },
          { id: 'alphabet-6', kind: 'letters' },
          // Typing transliterations is left to Sight Reading Letters, straight after.
          { id: 'alphabet-review', kind: 'review', asks: ['name', 'letter'] },
          // Every letter on its own, the commonest first: two rounds of 14 cover all 27 (see plannedRounds).
          { id: 'sight-reading-letters', kind: 'words', words: letterBank(SIGHT_READING), roundsToComplete: 2, roundSize: 14 },
          // Sight Reading Words. Its ID is from when it was the only Sight Reading.
          { id: 'transliteration', kind: 'words', words: glossed(SIGHT_READING), requires: 'sight-reading-letters' },
        ],
      },
      {
        id: 'diacritics',
        // Placeholder until the real lessons are written; keep the ID for the first one.
        // Opens once Sight Reading is complete: the letters come first.
        lessons: [{ id: 'diacritics-intro', kind: 'reading', requires: 'transliteration' }],
      },
    ],
  },
];

/** Every letter in a word bank, as a one-letter word, counted by how often it occurs there. */
export function letterBank(bank: WordBankEntry[]): WordBankEntry[] {
  const counts = new Map<string, number>();
  for (const { word, count } of bank) for (const letter of nfc(word)) counts.set(letter, (counts.get(letter) ?? 0) + count);
  return [...counts].map(([word, count]) => ({ word, count }));
}

/** A word bank with each word's meaning from src/data/glosses.ts. */
function glossed(bank: WordBankEntry[]): WordBankEntry[] {
  return bank.map((entry) => ({ ...entry, gloss: GLOSSES[entry.word] }));
}

/** In a reading lesson, a section of true/false questions: "## Quiz", or "## Quiz: <anything>" to tell several apart. */
const QUIZ_SECTION = /^Quiz(?::|$)/;
/** In any lesson, the text on its "Lesson complete" screen. */
const COMPLETE_SECTION = 'Complete';

function title(file: string): string {
  const { title } = copyDoc(file);
  if (!title) throw new Error(`src/content/${file} must start with a "# Title" line`);
  return title;
}

/**
 * A reading lesson's pages and the questions on each. `intro` is the text before
 * the first "##"; when it's empty, the first section is page 1. A quiz section
 * belongs to the page just before it.
 */
export function readingPages(
  file: string,
  intro: Copy,
  sections: Copy[],
): { pages: Copy[]; introHeading?: string; quizzes: (LessonQuiz | null)[] } {
  const pages: Copy[] = intro.text.trim() ? [intro] : [];
  const quizzes: (LessonQuiz | null)[] = pages.map(() => null);
  for (const section of sections) {
    if (!QUIZ_SECTION.test(section.section ?? '')) {
      pages.push(section);
      quizzes.push(null);
      continue;
    }
    const where = `src/content/${file}, ## ${section.section}`;
    if (pages.length === 0) throw new Error(`${where}: a quiz goes after the page it asks about, and there's no page before it`);
    if (quizzes.at(-1)) throw new Error(`${where}: the page before already has a quiz; put its questions in one section`);
    let quiz: LessonQuiz;
    try {
      quiz = { source: section, questions: parseTrueFalse(section.text) };
    } catch (e) {
      throw new Error(`${where}: ${(e as Error).message}`);
    }
    if (quiz.questions.length === 0) throw new Error(`${where}: no questions`);
    quizzes[quizzes.length - 1] = quiz;
  }
  if (pages.length === 0) return { pages: [intro], quizzes: [null] };
  return { pages, introHeading: pages[0] === intro ? undefined : pages[0].section!, quizzes };
}

function lessonFromFile({ id, kind, words = [], requires, reviewFrom, asks, roundsToComplete, roundSize }: LessonOrder): LessonDef {
  const file = `lessons/${id}.md`;
  const all = copySections(file);
  // The copy editor saves a section by its heading, so two with the same heading can't both be edited.
  const headings = all.map((s) => s.section);
  const repeated = headings.find((h, i) => headings.indexOf(h) !== i);
  if (repeated) throw new Error(`src/content/${file}: two sections are headed "## ${repeated}"; give each its own heading`);
  const complete = all.find((s) => s.section === COMPLETE_SECTION) ?? { text: '', file, section: COMPLETE_SECTION };
  const sections = all.filter((s) => s.section !== COMPLETE_SECTION);
  if (kind === 'letters' && sections.length === 0) throw new Error(`src/content/${file}: a letters lesson needs a "## letter" section per letter`);
  if ((kind === 'review' || kind === 'words') && sections.length > 0) throw new Error(`src/content/${file}: a ${kind} lesson has no sections`);
  if (kind === 'words' && words.length === 0) throw new Error(`Lesson ${id}: a words lesson needs \`words\` in the outline`);
  if ((reviewFrom || asks) && kind !== 'review') throw new Error(`Lesson ${id}: only a review lesson has \`reviewFrom\` or \`asks\``);
  if (asks?.length === 0) throw new Error(`Lesson ${id}: \`asks\` needs at least one way to ask`);
  if ((roundsToComplete !== undefined || roundSize !== undefined) && kind !== 'words') throw new Error(`Lesson ${id}: only a words lesson has rounds`);
  for (const n of [roundsToComplete, roundSize]) if (n !== undefined && !(Number.isInteger(n) && n > 0)) throw new Error(`Lesson ${id}: rounds need a whole number above 0, not ${n}`);
  const intro = copy(file, null);
  const reading = kind === 'reading' ? readingPages(file, intro, sections) : undefined;
  return {
    id,
    kind,
    title: title(file),
    intro: reading ? reading.pages[0] : intro,
    introHeading: reading?.introHeading,
    letters: kind === 'letters' ? sections.map((tip) => ({ letter: tip.section!, tip })) : [],
    pages: reading ? reading.pages.slice(1) : [],
    quizzes: reading ? reading.quizzes : [],
    words: kind === 'words' ? words : [],
    complete,
    requires,
    reviewFrom,
    asks,
    roundsToComplete,
    roundSize,
  };
}

function sectionFromFile({ id, lessons = [], sections = [] }: SectionOrder): SectionDef {
  const file = `sections/${id}.md`;
  return {
    id,
    title: title(file),
    intro: copy(file, null),
    lessons: lessons.map(lessonFromFile),
    sections: sections.map(sectionFromFile),
  };
}

export const course: SectionDef[] = OUTLINE.map(sectionFromFile);

/**
 * Letters that are easy to confuse. Practice prefers these as wrong answers,
 * so you learn to tell them apart.
 */
export const LOOK_ALIKES: string[][] = [
  ['ב', 'כ', 'פ'],
  ['ג', 'נ'],
  ['ד', 'ר', 'ך'],
  ['ה', 'ח', 'ת', 'ק'],
  ['ו', 'ז', 'י', 'ן'],
  ['ם', 'ס', 'מ'],
  ['ע', 'צ'],
  ['שׂ', 'שׁ'],
  ['ך', 'ן'],
  // A final form and its ordinary form
  ['כ', 'ך'],
  ['נ', 'ן'],
  ['פ', 'ף'],
  ['צ', 'ץ'],
];
