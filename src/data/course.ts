import { copy, copyDoc, copySections } from '../copy/content';
import { parseTrueFalse } from '../engine/quiz';
import type { LessonDef, LessonKind, LessonQuiz, SectionDef, WordAnswer, WordBankEntry } from '../engine/types';
import { mergeWordBanks } from '../engine/words';
import { GENESIS_1 } from './genesis1';
import { GLOSSES } from './glosses';
import { PHRASES, SENTENCES, type Passage } from './passages';
import { POINTED_WORDS, type PointedRow } from './pointedWords';
import { PSALM_2 } from './psalm2';
import { TRANSLATIONS } from './translations';

// The course outline: which sections and lessons there are, and their order.
// Section numbers (0, 1, 1.1…) come from this order. The text is in Markdown:
//
//   src/content/sections/<id>.md   "# Title", then an optional description
//   src/content/lessons/<id>.md    "# Title", the first page, then "##" sections:
//                                    'reading' lessons: one more page per section
//                                      (no text before the first "##": that
//                                      section is page 1, with its heading),
//                                      except "## Quiz": true/false questions at
//                                      the end (format in src/engine/quiz.ts)
//                                    'letters' lessons: one section per letter
//                                      taught, headed by the letter, holding its tip
//                                    'review' lessons: no sections
//                                    'words' lessons: no sections; the words
//                                      come from the outline's `words`
//                                  Any lesson: "## Complete", shown on the
//                                    "Lesson complete" screen (optional)
//
// A section with no lessons yet shows as "Coming soon".

interface LessonOrder {
  /** Completion is saved under this ID: don't rename it. Also the file name. */
  id: string;
  kind: LessonKind;
  /** 'words' lessons: the word bank. */
  words?: WordBankEntry[];
  /** 'words' lessons: how the answer is typed (default: letter by letter). */
  answer?: WordAnswer;
}

interface SectionOrder {
  /** Also the file name. */
  id: string;
  lessons?: LessonOrder[];
  sections?: SectionOrder[];
}

/** A row of src/data/pointedWords.ts as a word bank entry: a pointed word, with its syllables and meaning. */
function pointed([word, count, he, translit]: PointedRow): WordBankEntry {
  const parts = he.split('|');
  const sounds = translit.split('-');
  if (parts.length !== sounds.length) throw new Error(`pointedWords.ts: ${word} has ${parts.length} syllables but ${sounds.length} transliterated`);
  return { word, count, gloss: GLOSSES[word], syllables: parts.map((p, i) => ({ he: p, translit: sounds[i] })) };
}
const READING_WORDS = POINTED_WORDS.map(pointed);

/** Reading Phrases I takes phrases up to this many letters; Reading Phrases II, longer ones. */
const SHORT_PHRASE = 10;

/**
 * A phrase or sentence from src/data/passages.ts as a word bank entry, read
 * word by word. Words joined by a maqaf are one word here (עַל־פְּנֵי al-pene),
 * glossed together ("upon the face of").
 */
function passage({ count = 1, words }: Passage): WordBankEntry {
  const groups: { he: string[]; translit: string[]; gloss: string[] }[] = [];
  let open = false;
  for (const [word, translit, maqaf] of words) {
    if (!open) groups.push({ he: [], translit: [], gloss: [] });
    const g = groups.at(-1)!;
    g.he.push(word);
    g.translit.push(translit.replace(/-/g, ''));
    g.gloss.push(GLOSSES[word] ?? '');
    open = !!maqaf;
  }
  const parts = groups.map((g) => ({ he: g.he.join('־'), translit: g.translit.join('-'), gloss: g.gloss.join(' ') }));
  return { word: parts.map((p) => p.he).join(' '), count, words: parts };
}

/** A sentence, with where it's from and its translation, if the translation is still of these words. */
function sentence(s: Passage): WordBankEntry {
  const entry = passage(s);
  const t = TRANSLATIONS[s.ref];
  return { ...entry, ref: s.ref, translation: t?.he === entry.word ? t.en : undefined };
}

const SHORT_PHRASES = PHRASES.filter((p) => p.letters <= SHORT_PHRASE).map(passage);
const LONG_PHRASES = PHRASES.filter((p) => p.letters > SHORT_PHRASE).map(passage);
const SENTENCE_WORDS = SENTENCES.map(sentence);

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
          { id: 'alphabet-1', kind: 'letters' },
          { id: 'alphabet-2', kind: 'letters' },
          { id: 'alphabet-3', kind: 'letters' },
          { id: 'alphabet-4', kind: 'letters' },
          { id: 'alphabet-5', kind: 'letters' },
          { id: 'alphabet-6', kind: 'letters' },
          { id: 'alphabet-review', kind: 'review' },
          { id: 'transliteration', kind: 'words', words: mergeWordBanks(GENESIS_1, PSALM_2) },
        ],
      },
      {
        id: 'diacritics',
        // Placeholder until the real lessons are written; keep the ID for the first one.
        lessons: [{ id: 'diacritics-intro', kind: 'reading' }],
      },
      {
        id: 'extended-practice',
        lessons: [
          { id: 'reading-words', kind: 'words', answer: 'word', words: READING_WORDS },
          { id: 'reading-phrases-1', kind: 'words', answer: 'phrase', words: SHORT_PHRASES },
          { id: 'reading-phrases-2', kind: 'words', answer: 'phrase', words: LONG_PHRASES },
          { id: 'reading-sentences', kind: 'words', answer: 'phrase', words: SENTENCE_WORDS },
        ],
      },
    ],
  },
];

/** In a reading lesson, the section holding its true/false questions. */
const QUIZ_SECTION = 'Quiz';
/** In any lesson, the text on its "Lesson complete" screen. */
const COMPLETE_SECTION = 'Complete';

function title(file: string): string {
  const { title } = copyDoc(file);
  if (!title) throw new Error(`src/content/${file} must start with a "# Title" line`);
  return title;
}

function lessonFromFile({ id, kind, words = [], answer = 'letters' }: LessonOrder): LessonDef {
  const file = `lessons/${id}.md`;
  const all = copySections(file);
  const complete = all.find((s) => s.section === COMPLETE_SECTION) ?? { text: '', file, section: COMPLETE_SECTION };
  const sections = all.filter((s) => s.section !== COMPLETE_SECTION);
  if (kind === 'letters' && sections.length === 0) throw new Error(`src/content/${file}: a letters lesson needs a "## letter" section per letter`);
  if ((kind === 'review' || kind === 'words') && sections.length > 0) throw new Error(`src/content/${file}: a ${kind} lesson has no sections`);
  if (kind === 'words' && words.length === 0) throw new Error(`Lesson ${id}: a words lesson needs \`words\` in the outline`);
  const quizSection = kind === 'reading' ? sections.find((s) => s.section === QUIZ_SECTION) : undefined;
  let quiz: LessonQuiz | undefined;
  if (quizSection) {
    try {
      quiz = { source: quizSection, questions: parseTrueFalse(quizSection.text) };
    } catch (e) {
      throw new Error(`src/content/${file}, ## ${QUIZ_SECTION}: ${(e as Error).message}`);
    }
    if (quiz.questions.length === 0) throw new Error(`src/content/${file}: "## ${QUIZ_SECTION}" has no questions`);
  }
  let intro = copy(file, null);
  let introHeading: string | undefined;
  let pages = kind === 'reading' ? sections.filter((s) => s !== quizSection) : [];
  // A reading lesson whose file goes straight into "## Heading": that's page 1.
  if (kind === 'reading' && !intro.text.trim() && pages.length > 0) {
    [intro, ...pages] = pages;
    introHeading = intro.section!;
  }
  return {
    id,
    kind,
    title: title(file),
    intro,
    introHeading,
    letters: kind === 'letters' ? sections.map((tip) => ({ letter: tip.section!, tip })) : [],
    pages,
    quiz,
    words: kind === 'words' ? words : [],
    answer,
    complete,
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
