import { copy, copyDoc, copySections } from '../copy/content';
import { nfc } from '../engine/hebrew';
import { VOWEL_PLACEHOLDER } from '../engine/lessons';
import { parseQuiz } from '../engine/quiz';
import type { Direction, LessonDef, LessonKind, LessonQuiz, SectionDef, VowelEntry, WordAnswer, WordBankEntry } from '../engine/types';
import { mergeWordBanks, syllableBank } from '../engine/words';
import { letters, vowels } from './alphabet';
import { GENESIS_1 } from './genesis1';
import { GLOSSES } from './glosses';
import { PHRASES, SENTENCES, type Passage } from './passages';
import { DOTTED_WORDS, POINTED_WORDS, type PointedRow } from './pointedWords';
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
//                                  A 'letters' lesson's section can also be headed
//                                    by a vowel's name ("## Qamets", from
//                                    src/data/alphabet.ts): it teaches that vowel
//                                  A reading lesson's "## Quiz" can mix true/false
//                                    and multiple-choice questions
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
  /** 'letters' and 'review' lessons: what the practice asks (default: name, letter, translit). */
  directions?: Direction[];
  /** 'review' lessons: the lessons it reviews (default: every earlier lesson in its section). */
  reviews?: string[];
}

interface SectionOrder {
  /** Also the file name. */
  id: string;
  lessons?: LessonOrder[];
  sections?: SectionOrder[];
}

// ---------- Diacritics word banks ----------

/** A vowel lesson asks each vowel four ways: name it, pick it by name, read it, and long or short? */
const VOWEL_DIRECTIONS: Direction[] = ['name', 'letter', 'translit', 'length'];
/** The lessons that teach the vowels with full marks (not shewa): what the two vowel reviews cover. */
const VOWEL_LESSONS = ['vowels-a', 'vowels-e', 'vowels-iou', 'vowel-letters'];

const vowel = (name: string): VowelEntry => {
  const found = vowels.find((v) => v.name === name);
  if (!found) throw new Error(`No vowel ${name} in the alphabet data`);
  return found;
};
/** The vowels taught in Lessons 3–6: what the vowel Sight Reading levels put on a letter. */
const MARKED_VOWELS = ['Qamets', 'Patah', 'Tsere', 'Segol', 'Hireq', 'Holem', 'Qibbuts', 'Holem vav', 'Shureq', 'Hireq yod', 'Tsere yod'].map(vowel);
/** Vowels as lessons show them, on the placeholder ◌ (see VOWEL_PLACEHOLDER). */
function onCarrier(...names: string[]): string[] {
  return names.map((n) => nfc(VOWEL_PLACEHOLDER + vowel(n).sign));
}
const byLetter = (...list: string[]) => letters.filter((l) => list.includes(nfc(l.letter)));
/** Every letter that can start a syllable: no final forms, and ש only with its dot. */
const SYLLABLE_LETTERS = letters.filter((l) => !'ךםןףץ'.includes(l.letter));

/** A row of src/data/pointedWords.ts as a word bank entry, read syllable by syllable. */
function pointed([word, count, he, translit]: PointedRow): WordBankEntry {
  const parts = he.split('|');
  const sounds = translit.split('-');
  if (parts.length !== sounds.length) throw new Error(`pointedWords.ts: ${word} has ${parts.length} syllables but ${sounds.length} transliterated`);
  return { word, count, gloss: GLOSSES[word], syllables: parts.map((p, i) => ({ he: p, translit: sounds[i] })) };
}
const needs = (row: PointedRow) => row[4].split(' ').filter(Boolean);

/**
 * Real words of one open syllable (כִּי ki, לֹא lo), mixed into Vowel Sight
 * Reading 2. They come up more often than made-up syllables.
 */
const OPEN_WORDS = POINTED_WORDS.filter(([, , he, translit, tags]) => !he.includes('|') && /[aeiou]$/.test(translit) && !tags).map((row) => ({
  ...pointed(row),
  count: row[1] * 5,
}));

/**
 * Syllable Sight Reading 1: words that need nothing past the Syllables lesson's
 * said Shewa (no silent Shewa, doubling dot, furtive patah or qamets hatuf).
 * Syllable Sight Reading 2, at the end of the section, has every word.
 */
const SYLLABLE_WORDS = POINTED_WORDS.filter((row) => needs(row).length === 0).map(pointed);
const ALL_SYLLABLE_WORDS = POINTED_WORDS.map(pointed);

/** Reading Phrases I takes phrases up to this many letters; Reading Phrases II, longer ones. */
const SHORT_PHRASE = 10;

/**
 * A phrase or sentence from src/data/passages.ts as a word bank entry, read
 * word by word. Words joined by a maqaf are one word here (עַל־פְּנֵי al-pene),
 * glossed together ("upon the face of").
 */
function passage({ count = 1, words }: Passage, sentence?: { ref: string; translation: string }): WordBankEntry {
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
  return { word: parts.map((p) => p.he).join(' '), count, words: parts, ...sentence };
}
const SHORT_PHRASES = PHRASES.filter((p) => p.letters <= SHORT_PHRASE).map((p) => passage(p));
const LONG_PHRASES = PHRASES.filter((p) => p.letters > SHORT_PHRASE).map((p) => passage(p));
const SENTENCE_WORDS = SENTENCES.map((s) => passage(s, { ref: s.ref, translation: TRANSLATIONS[s.ref] }));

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
        lessons: [
          // Was a placeholder reading lesson; the ID stays so it stays finished.
          { id: 'diacritics-intro', kind: 'letters', directions: ['name', 'translit'] },
          { id: 'sight-reading-2', kind: 'words', words: DOTTED_WORDS },
          { id: 'vowels-a', kind: 'letters', directions: VOWEL_DIRECTIONS },
          { id: 'vowels-e', kind: 'letters', directions: VOWEL_DIRECTIONS },
          { id: 'vowels-iou', kind: 'letters', directions: VOWEL_DIRECTIONS },
          { id: 'vowel-letters', kind: 'letters', directions: VOWEL_DIRECTIONS },
          { id: 'vowels-review', kind: 'review', reviews: VOWEL_LESSONS },
          { id: 'vowel-length', kind: 'review', reviews: VOWEL_LESSONS, directions: ['length'] },
          { id: 'vowel-sight-reading-1', kind: 'words', answer: 'syllables', words: syllableBank(byLetter('א', 'ע'), MARKED_VOWELS) },
          { id: 'vowel-sight-reading-2', kind: 'words', answer: 'syllables', words: [...syllableBank(SYLLABLE_LETTERS, MARKED_VOWELS), ...OPEN_WORDS] },
          { id: 'shewa', kind: 'letters', directions: VOWEL_DIRECTIONS },
          { id: 'syllables', kind: 'reading' },
          { id: 'syllable-sight-reading', kind: 'words', answer: 'syllables', words: SYLLABLE_WORDS },
          { id: 'shewa-rules', kind: 'reading' },
          { id: 'doubling', kind: 'reading' },
          { id: 'gutturals', kind: 'reading' },
          { id: 'odds-and-ends', kind: 'reading' },
          { id: 'syllable-sight-reading-2', kind: 'words', answer: 'syllables', words: ALL_SYLLABLE_WORDS },
        ],
      },
      {
        id: 'extended-practice',
        lessons: [
          { id: 'reading-words', kind: 'words', answer: 'word', words: ALL_SYLLABLE_WORDS },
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

function lessonFromFile({ id, kind, words = [], answer = 'letters', directions, reviews }: LessonOrder): LessonDef {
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
      quiz = { source: quizSection, questions: parseQuiz(quizSection.text) };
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
    directions,
    reviews,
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
  // A letter with and without the dot that changes its sound
  ['ב', 'בּ'],
  ['כ', 'כּ'],
  ['פ', 'פּ'],
  // Vowels (on their carrier letter, as lessons show them)
  onCarrier('Tsere', 'Shewa'),
  onCarrier('Segol', 'Qibbuts'),
  onCarrier('Qamets', 'Patah'),
  onCarrier('Shureq', 'Holem vav'),
  onCarrier('Hireq', 'Hireq yod'),
];
