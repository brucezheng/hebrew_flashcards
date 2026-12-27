import { describe, expect, it } from 'vitest';
import { content } from '../data';
import { courseLetters, vowels } from '../data/alphabet';
import { LOOK_ALIKES, course } from '../data/course';
import { VOWEL_GROUPS } from '../data/vowelGroups';
import { DAGESH, nfc, stripPoints } from './hebrew';
import {
  DIRECTIONS,
  OPTION_COUNT,
  RETRY_GAP,
  SOUND_OPTIONS,
  VOWEL_DIRECTIONS,
  advance,
  advanceSounds,
  answerOf,
  choicesOf,
  buildCourse,
  checkSteps,
  chooseOptions,
  exerciseLesson,
  isNearSyllable,
  isSameAsFirst,
  isSyllableRight,
  lessonPageCount,
  lessonsIn,
  chooseSection,
  sectionFinished,
  sectionShown,
  letterWord,
  lockedBy,
  markSounds,
  nextCheckStep,
  nextLesson,
  nextPractice,
  pageOf,
  pageWays,
  placeAt,
  progressThrough,
  readingsLeft,
  soundOptions,
  soundOwner,
  soundsOf,
  startPractice,
  startSoundsPractice,
  syllableLetter,
  syllableMiss,
  syllableReadings,
  syllableSlip,
  syllablesOf,
  targetStage,
  tooLongForLetter,
  typedBoth,
  typedName,
  type Exercise,
} from './lessons';
import type { SectionDef } from './types';
import { findMixUp, findShapeReadings, hasVowels, isRight, isRightWithVowels, isVowelLetter, readLetters, ROUND_SIZES, wordVowelsNote } from './words';
import { isDoubled, isHardened, isVocal, splitTranslit, syllableEnd, syllablesIn } from './syllables';

/** Deterministic random numbers, so failures reproduce. */
function seeded(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
}

const sections = buildCourse(course, courseLetters, vowels);
const allLessons = lessonsIn(sections);
const alphabet = sections[1].sections[1]; // 1.2 Letters
const lesson = (id: string) => allLessons.find((l) => l.id === id)!;

describe('course', () => {
  it('is numbered from its outline: Section 0, then Section 1 with 1.1–1.6', () => {
    const outline = (list: typeof sections): unknown[] =>
      list.map((s) => [s.number, s.title, s.lessons.length, outline(s.sections)]);
    expect(outline(sections)).toEqual([
      ['0', 'Introduction (Start here!)', 1, []],
      [
        '1',
        'Writing system',
        0,
        [
          ['1.1', 'Hebrew Writing System Overview', 3, []],
          ['1.2', 'Letters', 12, []],
          ['1.3', 'Letter Variants', 7, []],
          ['1.4', 'Vowel Marks', 9, []],
          ['1.5', 'Syllables', 5, []],
          ['1.6', 'Wrapping Up the Hebrew Writing System', 3, []],
        ],
      ],
    ]);
  });

  it('starts with a reading lesson whose ## sections are its pages', () => {
    const [first] = allLessons;
    expect(first.id).toBe('welcome');
    expect(first.kind).toBe('reading');
    expect(first.items).toEqual([]);
    expect(first.pages.length).toBeGreaterThan(0);
    for (const page of first.pages) expect(page.section).toBeTruthy();
  });

  it('asks the Welcome lesson\'s true/false questions after the page they are about; they are not pages', () => {
    const [first] = allLessons;
    expect(first.exercises).toHaveLength(first.pages.length + 1);
    expect(first.exercises.every((page) => page.length === 1 && page[0].kind === 'quiz' && page[0].questions.length > 0)).toBe(true);
    for (const page of first.pages) expect(page.section).not.toMatch(/^Quiz/);
  });

  it('keeps the alphabet lesson IDs, so finished lessons stay finished', () => {
    expect(alphabet.lessons.map((l) => l.id)).toEqual([
      'letters-intro',
      'alphabet-1',
      'alphabet-2',
      'alphabet-review-alef-het',
      'alphabet-3',
      'alphabet-4',
      'alphabet-review-tet-pe',
      'alphabet-5',
      'alphabet-6',
      'alphabet-review',
      'sight-reading-letters',
      'transliteration',
    ]);
  });
});

describe('lesson pages', () => {
  it('counts the intro as page 1, then each reading page', () => {
    const welcome = lesson('welcome');
    expect(welcome.pages.length).toBeGreaterThan(0);
    expect(lessonPageCount(welcome)).toBe(welcome.pages.length + 1);
  });

  it('gives a letters lesson a page per letter and the summary', () => {
    const first = lesson('alphabet-1');
    expect(first.items.map((i) => i.name)).toEqual(['Alef', 'Bet', 'Gimel', 'Dalet']);
    expect(lessonPageCount(first)).toBe(6);
  });

  it('gives review and words lessons the intro alone', () => {
    expect(lessonPageCount(lesson('alphabet-review'))).toBe(1);
    expect(lessonPageCount(lesson('transliteration'))).toBe(1);
  });

  it('shows every page of every lesson on the page its address names', () => {
    for (const l of allLessons) {
      for (let page = 1; page <= lessonPageCount(l); page++) expect([l.id, pageOf(l, placeAt(l, page))]).toEqual([l.id, page]);
    }
  });

  it('opens a page number the lesson does not have on its last page or intro', () => {
    const welcome = lesson('welcome');
    expect(placeAt(welcome, 0)).toEqual({ name: 'intro' });
    expect(pageOf(welcome, placeAt(welcome, 99))).toBe(lessonPageCount(welcome));
    expect(pageOf(lesson('alphabet-1'), placeAt(lesson('alphabet-1'), 99))).toBe(6);
  });

  it('keeps quizzes, quick checks, practice and the end screen on the page they follow', () => {
    const welcome = lesson('welcome');
    const first = lesson('alphabet-1');
    // A reading quiz after the intro, and after the first reading page.
    expect(pageOf(welcome, { name: 'exercise', page: 0 })).toBe(1);
    expect(pageOf(welcome, { name: 'exercise', page: 1 })).toBe(pageOf(welcome, { name: 'page', index: 0 }));
    // Bet's quick check is on Bet's page.
    expect(pageOf(first, { name: 'check', index: 1 })).toBe(pageOf(first, { name: 'teach', index: 1 }));
    expect(pageOf(first, { name: 'ready' })).toBe(6);
    expect(pageOf(first, { name: 'practice', at: 6 })).toBe(6);
    expect(pageOf(welcome, { name: 'done', at: 3 })).toBe(3);
    // A words lesson's practice is on its intro.
    expect(pageOf(lesson('transliteration'), { name: 'words' })).toBe(1);
  });
});

describe('pageWays', () => {
  const quiz = { kind: 'quiz', source: { text: '', file: 'lessons/test.md', section: 'Quiz' }, questions: [] } as Exercise;
  // Page 1 asks a quiz; page 2 asks nothing.
  const reading = { kind: 'reading' as const, exercises: [[quiz], []] };

  it('asks what a page asks, with no way past it, until the lesson is complete', () => {
    expect(pageWays(reading, 0, false, false)).toEqual({ main: 'ask', other: null });
  });

  it('offers going on past it, second, for testing (dev server or Unlock all lessons)', () => {
    expect(pageWays(reading, 0, false, true)).toEqual({ main: 'ask', other: 'next' });
  });

  it('offers no way past what the last page asks, even for testing', () => {
    const endsWithQuiz = { kind: 'reading' as const, exercises: [[], [quiz]] };
    expect(pageWays(endsWithQuiz, 1, false, true)).toEqual({ main: 'ask', other: null });
  });

  it('counts the only page of a one-page lesson as the last', () => {
    expect(pageWays({ kind: 'reading', exercises: [[quiz]] }, 0, false, true)).toEqual({ main: 'ask', other: null });
  });

  it('has one list of exercises per page in every reading lesson', () => {
    for (const l of allLessons.filter((l) => l.kind === 'reading')) {
      expect(l.exercises.length, l.id).toBe(l.pages.length + 1);
    }
  });

  it('goes on first once the lesson is complete, with asking second', () => {
    expect(pageWays(reading, 0, true, false)).toEqual({ main: 'next', other: 'ask' });
    expect(pageWays(reading, 0, true, true)).toEqual({ main: 'next', other: 'ask' });
  });

  it('just goes on from a page that asks nothing, and from a lesson that is not a reading', () => {
    for (const completed of [false, true]) {
      for (const canSkip of [false, true]) {
        expect(pageWays(reading, 1, completed, canSkip)).toEqual({ main: 'next', other: null });
        expect(pageWays({ kind: 'letters', exercises: [] }, 0, completed, canSkip)).toEqual({ main: 'next', other: null });
      }
    }
  });

  it("finds the welcome lesson's first quiz", () => {
    expect(pageWays(lesson('welcome'), 0, false, false).main).toBe('ask');
  });

  it("asks a vowels lesson's intro quiz, with the letters' pages after it to skip on to", () => {
    const vowelsQuiz = { kind: 'vowels' as const, exercises: [[quiz]] };
    expect(pageWays(vowelsQuiz, 0, false, false)).toEqual({ main: 'ask', other: null });
    expect(pageWays(vowelsQuiz, 0, false, true)).toEqual({ main: 'ask', other: 'next' });
    expect(pageWays(vowelsQuiz, 0, true, false)).toEqual({ main: 'next', other: 'ask' });
  });
});

describe('nextLesson and nextPractice', () => {
  type Done = Record<string, unknown>;
  const done = (...ids: string[]): Done => Object.fromEntries(ids.map((id) => [id, { completedAt: 1 }]));
  const lockOf = (completed: Done) => (l: (typeof allLessons)[number]) => lockedBy(l, completed, allLessons);
  const next = (completed: Done) => nextLesson(allLessons, completed, lockOf(completed));
  const practice = (completed: Done, rounds: Record<string, number> = {}) =>
    nextPractice(allLessons, next(completed), (l) => rounds[l.id] ?? 0, lockOf(completed));
  /** Every lesson before the Sight Reading practices: the 0, 1.1 and 1.2 lessons. */
  const beforePractice = allLessons.slice(0, allLessons.findIndex((l) => l.id === 'sight-reading-letters')).map((l) => l.id);

  it('starts at the first lesson', () => {
    expect(next({})?.id).toBe(allLessons[0].id);
  });

  it('carries on after the furthest lesson finished, not the first one skipped', () => {
    expect(next(done('welcome', 'alphabet-3'))?.id).toBe('alphabet-4');
  });

  it('goes back to the first unfinished lesson once the last one is finished', () => {
    const last = allLessons.at(-1)!.id;
    expect(next(done('welcome', 'sight-reading-letters', 'transliteration', last))?.id).toBe(allLessons[1].id);
  });

  it('is undefined once every lesson is finished', () => {
    expect(next(done(...allLessons.map((l) => l.id)))).toBeUndefined();
  });

  it('gives the closest open lesson before a locked one, not counting practices', () => {
    // Dagesh is next, locked by Sight Reading Words; so are the Letter Variants lessons before it.
    expect(next(done('welcome', 'shin-sin'))?.id).toBe('alphabet-review');
  });

  it('gives the practice that opens a locked lesson when no lesson before it is open', () => {
    expect(next(done(...beforePractice, 'shin-sin'))?.id).toBe('sight-reading-letters');
    expect(next(done(...beforePractice, 'sight-reading-letters', 'shin-sin'))?.id).toBe('transliteration');
  });

  it('shows a practice that is next, even before any practice is done', () => {
    expect(next(done(...beforePractice))?.id).toBe('sight-reading-letters');
    expect(practice(done(...beforePractice))?.id).toBe('sight-reading-letters');
  });

  it('shows no practice until one has been done', () => {
    expect(practice({})).toBeUndefined();
    expect(practice(done('welcome', 'alphabet-3'))).toBeUndefined();
    expect(practice(done('welcome', 'alphabet-3'), { 'sight-reading-letters': 1 })?.id).toBe('sight-reading-letters');
  });

  it('shows the furthest open practice done', () => {
    const rounds = { 'sight-reading-letters': 2, transliteration: 1 };
    expect(practice(done('sight-reading-letters', 'shin-sin'), rounds)?.id).toBe('transliteration');
    // Rounds done while Sight Reading Words was open (dev tools), and now it's locked: the open one.
    expect(practice(done('welcome', 'alphabet-3'), rounds)?.id).toBe('sight-reading-letters');
  });
});

describe('hiding sections', () => {
  const intro = sections[0];
  const letters = sections[1].sections[1];
  const doneAll = (s: (typeof sections)[number]) => Object.fromEntries(lessonsIn([s]).map((l) => [l.id, { completedAt: 1 }]));

  it('shows a section until every lesson in it is done', () => {
    expect(sectionShown(intro, {}, {})).toBe(true);
    expect(sectionShown(letters, { 'letters-intro': { completedAt: 1 } }, {})).toBe(true);
    expect(sectionShown(intro, doneAll(intro), {})).toBe(false);
    expect(sectionShown(letters, doneAll(letters), {})).toBe(false);
  });

  it('counts a section\'s subsections: Writing system hides only once they are all done', () => {
    const writing = sections[1];
    expect(sectionShown(writing, doneAll(letters), {})).toBe(true);
    expect(sectionShown(writing, doneAll(writing), {})).toBe(false);
  });

  it('keeps what the learner chose, either way', () => {
    expect(sectionShown(intro, doneAll(intro), { introduction: true })).toBe(true);
    expect(sectionShown(intro, {}, { introduction: false })).toBe(false);
    // Choices for other sections, or none saved, change nothing.
    expect(sectionShown(intro, doneAll(intro), { letters: true })).toBe(false);
    expect(sectionShown(intro, {}, undefined)).toBe(true);
  });

  it('keeps only choices that differ from what the outline would do', () => {
    const partway = { 'letters-intro': { completedAt: 1 } };
    // Hidden partway through, then shown again: back to automatic, so it still hides once finished.
    const hidden = chooseSection({}, letters, partway, false);
    expect(hidden).toEqual({ letters: false });
    expect(chooseSection(hidden, letters, partway, true)).toEqual({});
    // A finished section opened to look back at stays open; hiding it again forgets that.
    const opened = chooseSection({ introduction: true }, letters, doneAll(letters), true);
    expect(opened).toEqual({ introduction: true, letters: true });
    expect(chooseSection(opened, letters, doneAll(letters), false)).toEqual({ introduction: true });
  });

  it('keeps a section with no lessons yet shown', () => {
    const empty = { ...intro, lessons: [], sections: [] };
    expect(sectionFinished(empty, {})).toBe(false);
    expect(sectionShown(empty, {}, {})).toBe(true);
  });
});

describe('the Syllables lesson', () => {
  it('ends its last page with words to split, each split at its vowels', () => {
    const syllables = lesson('syllables');
    const split = syllables.exercises.flat().find((e) => e.kind === 'split');
    if (split?.kind !== 'split') throw new Error('Syllables has no syllable split');
    expect(split.words.length).toBeGreaterThan(5);
    // Every word starts on a letter with a vowel, and every part after a split has one.
    for (const w of split.words) {
      expect(w.parts[0].role, w.word).toBe('vowel');
      for (const b of w.breaks) expect(w.parts[b].role, w.word).toBe('vowel');
    }
    // One word of one syllable, so leaving it whole is an answer too.
    expect(split.words.some((w) => w.breaks.length === 0)).toBe(true);
  });

  it('then has words to mark open or closed, with both kinds of syllable and both silent endings', () => {
    const marks = lesson('syllables').exercises.flat().find((e) => e.kind === 'open-closed');
    if (marks?.kind !== 'open-closed') throw new Error('Syllables has no open or closed practice');
    const ends = new Set(marks.words.flatMap((w) => syllablesIn(w).map(syllableEnd)));
    expect([...ends].sort()).toEqual(['closing', 'silent', 'vowel', 'vowel-letter']);
  });
});

describe('the Silent Sheva lesson', () => {
  const exercises = lesson('silent-sheva').exercises.flat();

  it('asks about every kind of vocal and silent Sheva the rules settle, as many of each', () => {
    const sheva = exercises.find((e) => e.kind === 'sheva');
    if (sheva?.kind !== 'sheva') throw new Error('Silent Sheva has no Vocal or Silent');
    expect(new Set(sheva.words.map((q) => q.reason))).toEqual(new Set(['start', 'doubled', 'second', 'short', 'end']));
    expect(sheva.words.filter(isVocal).length).toBe(sheva.words.length / 2);
  });

  it('then has words to split, with Shevas of both kinds', () => {
    const split = exercises.find((e) => e.kind === 'split');
    if (split?.kind !== 'split') throw new Error('Silent Sheva has no syllable split');
    expect(split.words.map((w) => splitTranslit(w))).toEqual(['be-re-shit', 'vay-hi', 'mav-dil', 'de-rekh', 'yish-re-tsu', "ham-me-'o-rot", 'le-mem-she-let', "ve-ha-'a-rets", 'maz-ria', 'de-va-ray']);
  });
});

describe('the Doubling Dagesh lesson', () => {
  const exercises = lesson('doubling-dagesh').exercises.flat();

  it('asks about doubled letters and not doubled ones, with hard letters and others at the start of a word', () => {
    const doubled = exercises.find((e) => e.kind === 'doubled');
    if (doubled?.kind !== 'doubled') throw new Error('Doubling Dagesh has no Doubled or Not');
    expect(new Set(doubled.words.map((q) => `${isDoubled(q) ? 'doubled' : 'start'}${isHardened(q.word.parts[q.at]) ? ' hard' : ''}`))).toEqual(new Set(['doubled', 'doubled hard', 'start', 'start hard']));
  });

  it('then has words to split, most with a doubled letter and one whose dagesh only starts the word', () => {
    const split = exercises.find((e) => e.kind === 'split');
    if (split?.kind !== 'split') throw new Error('Doubling Dagesh has no syllable split');
    expect(split.words.map((w) => splitTranslit(w))).toEqual(['ham-ma-yim', 'ẖay-ya', 'yit-ten', "ba-'a-rets", 'hay-yom', 'ap-po', 'hin-ne', 'hash-sha-ma-yim']);
    // A letter that isn't doubled gets "{letter} starts the word" when it's split, so that has to be true.
    for (const w of split.words) w.parts.forEach((p, i) => p.dagesh && !p.dagesh.doubles && expect(i, w.word).toBe(0));
  });
});

describe('locked lessons', () => {
  it('keeps Letter Variants and Vowel Marks locked until Sight Reading is complete', () => {
    for (const id of ['shin-sin', 'vowel-marks']) {
      expect(lockedBy(lesson(id), {}, allLessons)?.id).toBe('transliteration');
      expect(lockedBy(lesson(id), { 'alphabet-review': { completedAt: 1 } }, allLessons)?.id).toBe('transliteration');
      expect(lockedBy(lesson(id), { transliteration: { completedAt: 1 } }, allLessons)).toBeUndefined();
    }
  });

  it('keeps Sight Reading Words locked until Sight Reading Letters is complete', () => {
    const words = lesson('transliteration');
    expect(lockedBy(words, {}, allLessons)?.id).toBe('sight-reading-letters');
    expect(lockedBy(words, { 'sight-reading-letters': { completedAt: 1 } }, allLessons)).toBeUndefined();
  });

  it('leaves lessons without a requirement open', () => {
    expect(allLessons.filter((l) => lockedBy(l, {}, allLessons)).map((l) => l.id)).toEqual(['transliteration', 'sound-changes', 'fixing-spelling', 'shin-sin', 'dagesh', 'vav-vowels', 'letter-variants-review', 'sight-reading-variants', 'vowel-marks', 'a-vowels', 'i-e-vowels', 'o-u-vowels', 'sheva', 'vowel-review', 'sight-reading-vowels', 'exceptions', 'sight-reading-vowels-2', 'syllables', 'doubling-dagesh', 'silent-sheva', 'syllable-splitting', 'sight-reading-syllables', 'full-sight-reading', 'reading-genesis-1', 'reading-psalms-1-2']);
  });

  it('refuses a requirement that is missing or comes later', () => {
    const requiring = (id: string, requires: string) => {
      const set = (defs: SectionDef[]): SectionDef[] =>
        defs.map((d) => ({ ...d, lessons: d.lessons.map((l) => (l.id === id ? { ...l, requires } : l)), sections: set(d.sections) }));
      return set(course);
    };
    expect(() => buildCourse(requiring('shin-sin', 'nope'), courseLetters, vowels)).toThrow(/isn't in the course/);
    expect(() => buildCourse(requiring('welcome', 'transliteration'), courseLetters, vowels)).toThrow(/comes after it/);
  });
});

describe('Shin and Sin', () => {
  const shinSin = lesson('shin-sin');
  const [[practice, sightReading]] = shinSin.exercises;

  it('practices Shin and Sin after its one page, then goes straight into sight reading words', () => {
    expect(shinSin.kind).toBe('reading');
    expect(shinSin.pages).toEqual([]);
    expect(practice?.kind).toBe('letters');
    expect(sightReading?.kind).toBe('words');
    expect(shinSin.exercises).toHaveLength(1);
  });

  it('teaches each dotted letter with its one sound, and its card note as the tip', () => {
    if (practice?.kind !== 'letters') throw new Error('no practice');
    expect(practice.items.map((i) => [i.id, i.name, i.translit, i.also])).toEqual([
      [nfc('שׁ'), 'Shin', 'sh', []],
      [nfc('שׂ'), 'Sin', 's', []],
    ]);
    for (const item of practice.items) expect(item.tip.file).toBe('notes/letters.md');
    expect(practice.items[1].tip.text).toMatch(/left/);
  });

  it("gives a bare ש in a practice Shin's note as its tip", () => {
    const withBare = (defs: SectionDef[]): SectionDef[] =>
      defs.map((d) => ({
        ...d,
        sections: withBare(d.sections),
        lessons: d.lessons.map((l) =>
          l.id === 'shin-sin' ? { ...l, exercises: [[{ kind: 'letters' as const, source: l.intro, letters: ['ש', 'ס'] }]] } : l,
        ),
      }));
    const built = lessonsIn(buildCourse(withBare(course), courseLetters, vowels)).find((l) => l.id === 'shin-sin')!;
    const [[bare]] = built.exercises;
    if (bare.kind !== 'letters') throw new Error('no practice');
    expect(bare.items[0].tip.text).toMatch(/Shin/);
  });

  it('asks each of the two letters three ways, with only the other as the wrong answer', () => {
    if (practice?.kind !== 'letters') throw new Error('no practice');
    const drill = exerciseLesson(shinSin, practice.items);
    const started = startPractice(drill, LOOK_ALIKES, seeded(3));
    expect(started.queue).toHaveLength(6);
    expect(started.queue.map((q) => q.direction).sort()).toEqual(['letter', 'letter', 'name', 'name', 'translit', 'translit']);
    for (const q of started.queue.filter((q) => q.direction !== 'translit')) {
      expect(q.options.map((o) => o.id).sort()).toEqual([nfc('שׁ'), nfc('שׂ')].sort());
    }
    // Sin typed as sh is a near miss: read as Shin.
    const sin = practice.items[1];
    expect(isRight(letterWord(sin), 's')).toBe(true);
    expect(isRight(letterWord(sin), 'sh')).toBe(false);
    const known = practice.items.map((k) => ({ letter: k.id, name: k.name, translit: k.translit, also: k.also }));
    expect(findMixUp(letterWord(sin), 'sh', known, LOOK_ALIKES)?.readAs.name).toBe('Shin');
  });

  it('sight reads words whose ש has a dot, with the dotted letters among those an answer can be read as', () => {
    if (sightReading?.kind !== 'words') throw new Error('no sight reading');
    expect(sightReading.words.length).toBe(4);
    const dotted = sightReading.words.flatMap((w) => w.letters).filter((l) => l.letter.startsWith('ש'));
    expect(new Set(dotted.map((l) => l.letter))).toEqual(new Set([nfc('שׁ'), nfc('שׂ')]));
    for (const l of dotted) expect(l.also).toBeUndefined();
    for (const w of sightReading.words) expect(w.gloss).toBeTruthy();
    expect(sightReading.known.map((k) => k.id)).toEqual(expect.arrayContaining([nfc('שׁ'), nfc('שׂ'), 'ש', 'א']));
  });
});

describe('Dagesh', () => {
  const dagesh = lesson('dagesh');
  const pages = dagesh.exercises.slice(1);
  const known = (items: { id: string; name: string; translit: string; also: string[] }[]) =>
    items.map((k) => ({ letter: k.id, name: k.name, translit: k.translit, also: k.also }));

  it('has a page per letter, each followed by a practice and then sight reading', () => {
    expect(dagesh.pages.map((p) => p.section)).toEqual(['Bet and Vet', 'Kaf and Khaf', 'Pe and Fe']);
    expect(dagesh.exercises[0]).toEqual([]);
    for (const page of pages) expect(page.map((e) => e.kind)).toEqual(['letters', 'words']);
  });

  it('shows the letters with a dagesh on its card in the course, and Shin and Sin shows Shin and Sin', () => {
    expect(dagesh.preview.map((i) => i.id)).toEqual([nfc('בּ'), nfc('כּ'), nfc('פּ')]);
    expect(lesson('shin-sin').preview.map((i) => i.id)).toEqual([nfc('שׁ'), nfc('שׂ')]);
    expect(lesson('alphabet-1').preview).toEqual(lesson('alphabet-1').items);
    expect(lesson('transliteration').preview).toEqual([]);
  });

  it('practices each letter with and without its dagesh, by their own names and one sound each', () => {
    const practised = pages.map(([p]) => (p.kind === 'letters' ? p.items.map((i) => [i.id, i.name, i.translit, i.also]) : []));
    expect(practised).toEqual([
      [[nfc('בּ'), 'Bet', 'b', []], ['ב', 'Vet', 'v', []]],
      [[nfc('כּ'), 'Kaf', 'k', []], ['כ', 'Khaf', 'kh', []]],
      [[nfc('פּ'), 'Pe', 'p', []], ['פ', 'Fe', 'f', []]],
    ]);
    const [bet] = pages[0];
    if (bet.kind !== 'letters') throw new Error('no practice');
    const vet = bet.items[1];
    expect(findMixUp(letterWord(vet), 'b', known(bet.items), LOOK_ALIKES)?.readAs.name).toBe('Bet');
    expect(findMixUp(letterWord(bet.items[0]), 'v', known(bet.items), LOOK_ALIKES)?.readAs.name).toBe('Vet');
  });

  it("reads a bare letter in sight reading by its missing dagesh once that's been practised, and not before", () => {
    const words = (page: Exercise[]) => (page[1].kind === 'words' ? page[1] : null)!;
    const [bet, kaf] = [words(pages[0]), words(pages[1])];
    const tov = bet.words.find((w) => w.word === 'טוב')!;
    expect(isRight(tov, 'tvv')).toBe(true);
    expect(isRight(tov, 'tvb')).toBe(false); // no dot: Vet
    expect(findMixUp(tov, 'tvb', known(bet.known), LOOK_ALIKES)?.readAs.name).toBe('Bet');
    expect(isRight(bet.words.find((w) => w.word === nfc('בּרא'))!, "br'")).toBe(true);
    const lakhem = kaf.words.find((w) => w.word === 'לכם')!;
    expect(isRight(lakhem, 'lkhm')).toBe(true);
    expect(isRight(lakhem, 'lkm')).toBe(false);
    // Before the Dagesh lesson, a bare ב is still either.
    const [[, shinSinWords]] = lesson('shin-sin').exercises;
    if (shinSinWords.kind !== 'words') throw new Error('no sight reading');
    const esev = shinSinWords.words.find((w) => w.word === nfc('עשׂב'))!;
    expect(isRight(esev, "'sb") && isRight(esev, "'sv")).toBe(true);
    // Sight Reading Words, earlier still, is untouched.
    expect(isRight(lesson('transliteration').words.find((w) => w.word === 'טוב')!, 'tvb')).toBe(true);
  });

  it("keeps calling the bare letters Bet, Kaf and Pe in the Letters lessons", () => {
    expect(lesson('alphabet-1').items.find((i) => i.id === 'ב')?.name).toBe('Bet');
    expect(lesson('alphabet-3').items.find((i) => i.id === 'כ')?.name).toBe('Kaf');
  });
});

describe('Vav Vowels', () => {
  const vav = lesson('vav-vowels');
  const [quizU] = vav.exercises[0];
  const [quizO] = vav.exercises[1];
  const [practice, sight] = vav.exercises[2];
  const known = (items: { id: string; name: string; translit: string; also: string[] }[]) =>
    items.map((k) => ({ letter: k.id, name: k.name, translit: k.translit, also: k.also }));
  if (practice.kind !== 'letters' || sight.kind !== 'words') throw new Error('no practice or sight reading');

  it('has a page on how Vav became u and one on how it became o, each with a quiz, then one on the three Vavs with a practice and six words to sight read after', () => {
    expect(vav.introHeading).toBe('How Vav became U');
    expect(vav.pages.map((p) => p.section)).toEqual(['How Vav became O', 'Three Vavs']);
    expect(quizU.kind === 'quiz' && quizU.questions).toHaveLength(4);
    expect(quizO.kind === 'quiz' && quizO.questions).toHaveLength(4);
    expect(sight.words).toHaveLength(6);
    expect(vav.preview.map((i) => i.id)).toEqual(['וֹ', 'וּ'].map(nfc));
  });

  it('practices Vav and Vav as a vowel letter, each by its own name and sound', () => {
    expect(practice.items.map((i) => [i.id, i.name, i.translit, i.also])).toEqual([
      ['ו', 'Vav', 'v', []],
      [nfc('וֹ'), 'Holam vav', 'o', []],
      [nfc('וּ'), 'Shuruk', 'u', []],
    ]);
  });

  it('types a vowel letter as its vowel in sight reading', () => {
    const word = (w: string) => sight.words.find((x) => x.word === nfc(w))!;
    expect(sight.words.map((w) => w.translit)).toEqual(['yom', "vy'mr", 'vruẖ', 'tov', 'ykvu', 'pru']);
    expect(isRight(word('יוֹם'), 'yom')).toBe(true);
    expect(isRight(word('יוֹם'), 'yvm')).toBe(false);
    // The o is the letter, not the learner sounding the word out.
    expect(isRightWithVowels(word('יוֹם'), 'yom')).toBe(false);
    expect(isRightWithVowels(word('ויאמר'), 'vayomer')).toBe(true);
  });

  it('calls reading one Vav as another a near miss', () => {
    const word = (w: string) => sight.words.find((x) => x.word === nfc(w))!;
    const letters = known(sight.known);
    expect(findMixUp(word('יוֹם'), 'yvm', letters, LOOK_ALIKES)?.readAs.name).toBe('Vav');
    expect(findMixUp(word('יוֹם'), 'yum', letters, LOOK_ALIKES)?.readAs.name).toBe('Shuruk');
    expect(findMixUp(word('פּרוּ'), 'pro', letters, LOOK_ALIKES)?.readAs.name).toBe('Holam vav');
    expect(findMixUp(word('ויאמר'), "oy'mr", letters, LOOK_ALIKES)?.readAs.name).toBe('Holam vav');
  });

  it("doesn't take an o or u for sounding out once they're letters, but still an a, e or i", () => {
    const letters = known(practice.items);
    expect(hasVowels('o', letters)).toBe(false);
    expect(hasVowels('u', letters)).toBe(false);
    expect(hasVowels('va', letters)).toBe(true);
    expect(hasVowels('o')).toBe(true);
  });

  it('has its own note for a sounded-out answer, since a vowel is sometimes part of the answer', () => {
    expect(wordVowelsNote(sight.words)).toBe('quiz.word-vowel-letters');
    const [, shinSin] = lesson('shin-sin').exercises[0];
    if (shinSin.kind !== 'words') throw new Error('no sight reading');
    expect(wordVowelsNote(shinSin.words)).toBe('quiz.word-vowels');
    expect(wordVowelsNote(lesson('transliteration').words)).toBe('quiz.word-vowels');
  });

  it('knows Holam vav and Shuruk are written with a vowel, and Vav is not', () => {
    expect(practice.items.map((i) => isVowelLetter(i))).toEqual([false, true, true]);
  });

  it("lines up an answer with a vowel letter's vowel, rather than leaving the vowel out", () => {
    const yom = sight.words.find((x) => x.word === nfc('יוֹם'))!;
    expect(readLetters(yom, 'yom', known(sight.known)).map((r) => [r.typed, r.right])).toEqual([
      ['y', true],
      ['o', true],
      ['m', true],
    ]);
    expect(readLetters(yom, 'yvm', known(sight.known)).map((r) => r.right)).toEqual([true, false, true]);
    // An o for Shuruk is that letter misread, not a vowel to leave out.
    const pru = sight.words.find((x) => x.word === nfc('פּרוּ'))!;
    expect(readLetters(pru, 'pro', known(sight.known)).map((r) => [r.typed, r.right])).toEqual([
      ['p', true],
      ['r', true],
      ['o', false],
    ]);
  });
});

describe('Review: Letter Variants', () => {
  const review = lesson('letter-variants-review');
  const variants = ['שׁ', 'שׂ', 'בּ', 'ב', 'כּ', 'כ', 'פּ', 'פ', 'ו', 'וֹ', 'וּ'].map(nfc);

  it('comes straight after Vav, then Sight Reading Letter Variants ends Letter Variants', () => {
    expect(sections[1].sections[2].lessons.slice(-3).map((l) => l.id)).toEqual(['vav-vowels', 'letter-variants-review', 'sight-reading-variants']);
    expect(review.title).toBe('Review: Letter Variants');
    expect(review.review).toBe(true);
    expect(review.items).toEqual([]);
  });

  it('asks every letter variant the section practised, once each, all three ways', () => {
    expect(review.practiceItems.map((i) => i.id)).toEqual(variants);
    expect(review.asks).toEqual(DIRECTIONS);
    const p = startPractice(review, LOOK_ALIKES, seeded(1));
    expect(p.queue.map((q) => q.item.id).sort()).toEqual([...variants].sort());
  });

  it('asks each variant as the practice taught it: ב is Vet, v, and its wrong answers are Vet too', () => {
    expect(review.practiceItems.find((i) => i.id === 'ב')).toMatchObject({ name: 'Vet', translit: 'v', also: [] });
    expect(review.practiceItems.find((i) => i.id === nfc('וֹ'))?.translit).toBe('o');
    expect(review.known.filter((k) => k.id === 'ב').map((k) => k.name)).toEqual(['Vet']);
    // Two letters with the same name couldn't be told apart: a bare ש is left out once שׁ and שׂ are taught.
    const names = review.known.map((k) => k.name);
    expect(names.filter((n, i) => names.indexOf(n) !== i)).toEqual([]);
    expect(review.known.some((k) => k.id === 'ש')).toBe(false);
    for (let seed = 1; seed <= 200; seed++) {
      const p = startPractice(review, LOOK_ALIKES, seeded(seed));
      for (const q of p.queue) {
        if (q.direction === 'translit') continue;
        expect(q.options).toHaveLength(OPTION_COUNT);
        const shown = q.options.map((o) => o.name);
        expect(new Set(shown).size).toBe(shown.length);
      }
    }
  });
});

describe('Practice: Sight Reading Letter Variants', () => {
  const practice = lesson('sight-reading-variants');
  const letterOf = (word: string, i: number) => practice.words.find((w) => w.word === nfc(word))!.letters[i];

  it("reads Sight Reading Words' words, with their variants written in, and Psalm 1's", () => {
    expect(practice.title).toBe('Practice: Sight Reading Letter Variants');
    const bare = new Set(practice.words.map((w) => stripPoints(w.word)));
    const earlier = lesson('transliteration').words.map((w) => w.word);
    expect(earlier.filter((w) => !bare.has(w))).toEqual([]);
    // Psalm 1: words Sight Reading Words never asks, from אשׁרי האישׁ "blessed is the man" on.
    const fresh = [...bare].filter((w) => !earlier.includes(w));
    expect(fresh).toHaveLength(42);
    expect(fresh).toEqual(expect.arrayContaining(['האיש', 'צדיקים', 'רשעים', 'ובתורתו']));
    expect(practice.words.find((w) => w.word === nfc('אשׁר'))?.count).toBe(13); // 9 in Genesis 1 and Psalm 2, 4 in Psalm 1
    for (const w of practice.words) expect(w.gloss, w.word).toBeTruthy();
    const letters = new Set(practice.words.flatMap((w) => w.letters.map((l) => l.letter)));
    for (const variant of ['שׁ', 'שׂ', 'בּ', 'ב', 'כּ', 'כ', 'פּ', 'פ', 'ו', 'וֹ', 'וּ'].map(nfc)) expect(letters.has(variant)).toBe(true);
    expect(letters.has('ש')).toBe(false);
  });

  it('reads each letter as its dots say: ב is v and בּ is b, וֹ is o and וּ is u', () => {
    expect(letterOf('בּרא', 0)).toMatchObject({ translit: 'b' });
    expect(letterOf('ערב', 2)).toMatchObject({ translit: 'v' });
    expect(letterOf('בּרא', 0).also ?? []).toEqual([]);
    expect(letterOf('ערב', 2).also ?? []).toEqual([]);
    expect(letterOf('טוֹב', 1).translit).toBe('o');
    expect(letterOf('וּבין', 0).translit).toBe('u');
    expect(practice.known.find((k) => k.id === nfc('שׂ'))?.name).toBe('Sin');
  });

  it("keeps every round at 25 words, Sight Reading Words' most, rather than starting at 10", () => {
    expect(practice.rounds).toMatchObject({ toComplete: 2, lettersOnly: false, size: 25 });
    expect(practice.rounds?.size).toBe(Math.max(...ROUND_SIZES.map((s) => s.words)));
    expect(lesson('transliteration').rounds?.size).toBeUndefined();
  });

  it('asks each round in a random order, where the other word practices go shortest first', () => {
    expect(practice.rounds?.order).toBe('shuffled');
    expect(lesson('transliteration').rounds?.order).toBe('easiest-first');
  });

  it('picks words by the cube root of how often they occur, where Sight Reading Words takes the square root', () => {
    expect(practice.rounds?.frequencyRoot).toBe(3);
    expect(lesson('transliteration').rounds?.frequencyRoot).toBe(2);
  });
});

describe('alphabet lessons', () => {
  it('start small: four letters a lesson, then five, then the final forms', () => {
    const letterLessons = alphabet.lessons.filter((l) => l.kind === 'letters');
    expect(letterLessons.map((l) => l.items.length)).toEqual([4, 4, 4, 5, 5, 5]);
    expect(letterLessons.map((l) => l.items.map((i) => i.id).join(''))).toEqual(['אבגד', 'הוזח', 'טיכל', 'מנסעפ', 'צקרשת', 'ךםןףץ']);
  });

  it('teach every letter shape once, without dagesh, before the review', () => {
    const taught = alphabet.lessons.flatMap((l) => l.items.map((i) => i.id));
    const shapes = Array.from({ length: 0x05ea - 0x05d0 + 1 }, (_, i) => String.fromCodePoint(0x05d0 + i));
    expect([...taught].sort()).toEqual([...shapes].sort()); // 22 letters + 5 final forms
    expect(taught.some((t) => t.includes(DAGESH))).toBe(false);
  });

  it('introduce ב, כ, פ and ש with both sounds, both transliterations and the name people usually say', () => {
    const bet = lesson('alphabet-1').items.find((i) => i.id === 'ב');
    expect(bet).toMatchObject({
      sound: 'b as in "boy" or v as in "vine"',
      hebrewName: nfc('בֵּית'),
      nameTranslit: 'bet',
      translit: 'b',
      also: ['v'],
    });
    const kaf = lesson('alphabet-3').items.find((i) => i.id === 'כ');
    expect(kaf).toMatchObject({ hebrewName: nfc('כַּף'), nameTranslit: 'kaf', translit: 'k', also: ['kh'] });
    const pe = lesson('alphabet-4').items.find((i) => i.id === 'פ');
    expect(pe).toMatchObject({
      sound: 'p as in "pen" or f as in "fun"',
      hebrewName: nfc('פֵּא'),
      nameTranslit: 'pe',
      translit: 'p',
      also: ['f'],
    });
    const shin = lesson('alphabet-5').items.find((i) => i.id === 'ש');
    expect(shin).toMatchObject({ name: 'Shin', sound: 'sh as in "shut" or s as in "sit"', nameTranslit: 'shin', translit: 'sh', also: ['s'] });
    // A final form has one sound, but is called by the same name as its letter.
    const finalKaf = lesson('alphabet-6').items.find((i) => i.id === 'ך');
    expect(finalKaf).toMatchObject({ nameTranslit: 'kaf sofit', translit: 'kh', also: [] });
    expect(lesson('alphabet-1').items.find((i) => i.id === 'ג')?.also).toEqual([]);
    // The flashcard keeps the bare form's own transliteration, sound and name.
    expect(content.letters.find((l) => l.letter === 'ב')).toMatchObject({ translit: 'v', sound: 'v as in "vine"', nameTranslit: 'vet' });
  });

  it('end with a review (then the Sight Reading practices) that practices everything and teaches nothing new', () => {
    const review = lesson('alphabet-review');
    expect(review.title).toBe('Review: Alef to Tav');
    expect(review.review).toBe(true);
    expect(review.items).toEqual([]);
    expect(review.practiceItems).toHaveLength(27);
  });

  it('leave typing transliterations out of the last review: Sight Reading Letters, straight after, does that', () => {
    expect(lesson('alphabet-review').asks).toEqual(['name', 'letter']);
    for (const seed of [1, 2, 3, 4, 5]) {
      const p = startPractice(lesson('alphabet-review'), LOOK_ALIKES, seeded(seed));
      expect(p.queue.every((q) => q.direction !== 'translit' && q.options.length === OPTION_COUNT)).toBe(true);
    }
    // The shorter reviews still ask all three ways.
    expect(lesson('alphabet-review-alef-het').asks).toEqual(DIRECTIONS);
    expect(lesson('alphabet-review-tet-pe').asks).toEqual(DIRECTIONS);
  });

  it('end with two Sight Reading practices: letters on their own (two rounds), then words (five)', () => {
    const letters = lesson('sight-reading-letters');
    expect(letters.title).toBe('Practice: Sight Reading Letters');
    expect(letters.rounds).toMatchObject({ toComplete: 2, lettersOnly: true });
    // Every letter and final form, each on its own.
    expect(letters.words.map((w) => w.word).sort()).toEqual(lesson('alphabet-review').practiceItems.map((i) => i.id).sort());
    const words = lesson('transliteration');
    expect(words.title).toBe('Practice: Sight Reading Words');
    expect(words.rounds).toMatchObject({ toComplete: 5, lettersOnly: false });
    expect(lesson('alphabet-1').rounds).toBeUndefined();
  });

  it('have shorter reviews along the way: Alef to Het, then Tet to Pe', () => {
    const letters = (id: string) => lesson(id).practiceItems.map((i) => i.id).join('');
    expect(lesson('alphabet-review-alef-het').title).toBe('Review: Alef to Het');
    expect(letters('alphabet-review-alef-het')).toBe('אבגדהוזח');
    expect(lesson('alphabet-review-tet-pe').title).toBe('Review: Tet to Pe');
    expect(letters('alphabet-review-tet-pe')).toBe('טיכלמנסעפ');
    for (const id of ['alphabet-review-alef-het', 'alphabet-review-tet-pe']) {
      expect(lesson(id).review).toBe(true);
      expect(lesson(id).items).toEqual([]);
    }
    // Options can still come from any letter taught so far: נ's look-alike ג is from before Tet.
    expect(lesson('alphabet-review-tet-pe').known.map((k) => k.id)).toContain('ג');
  });

  it('refuses a review that starts from a lesson that is not earlier in its section', () => {
    const reviewFrom = (from: string) =>
      course.map((s) => ({
        ...s,
        sections: s.sections.map((sub) => ({
          ...sub,
          lessons: sub.lessons.map((l) => (l.id === 'alphabet-review-tet-pe' ? { ...l, reviewFrom: from } : l)),
        })),
      }));
    expect(() => buildCourse(reviewFrom('alphabet-5'), courseLetters, vowels)).toThrow(/isn't an earlier lesson in its section/);
    expect(() => buildCourse(reviewFrom('alphabets'), courseLetters, vowels)).toThrow(/isn't an earlier lesson in its section/);
    expect(() => buildCourse(reviewFrom('alphabet-review-tet-pe'), courseLetters, vowels)).toThrow(/isn't an earlier lesson in its section/);
  });

  // A letter's tip may be empty (its page then shows no tip); only the letters themselves are checked.
  it('only use letters and vowel marks that exist', () => {
    const letters = new Set([...courseLetters.map((l) => nfc(l.letter)), ...vowels.map((v) => nfc(v.sign))]);
    for (const group of LOOK_ALIKES) for (const g of group) expect(letters.has(nfc(g)), g).toBe(true);
  });
});

describe('answer options', () => {
  it('are four different letters, including the answer, all already taught', () => {
    const l = lesson('alphabet-3');
    for (let seed = 1; seed <= 20; seed++) {
      for (const item of l.practiceItems) {
        const options = chooseOptions(item, l.known, LOOK_ALIKES, seeded(seed));
        expect(options).toHaveLength(OPTION_COUNT);
        expect(new Set(options.map((o) => o.id)).size).toBe(OPTION_COUNT);
        expect(options).toContain(item);
        for (const o of options) expect(l.known).toContain(o);
      }
    }
  });

  it('prefer look-alikes once both have been taught', () => {
    const dalet = (id: string) => lesson(id).known.find((i) => i.id === 'ד')!;
    for (let seed = 1; seed <= 20; seed++) {
      // Lesson 5 teaches ר, so it is always a wrong answer for ד.
      const ids = chooseOptions(dalet('alphabet-5'), lesson('alphabet-5').known, LOOK_ALIKES, seeded(seed)).map((o) => o.id);
      expect(ids).toContain('ר');
    }
  });
});

describe('the practice target', () => {
  const stages = (toComplete: number) => Array.from({ length: toComplete }, (_, rounds) => targetStage(rounds, toComplete, false));

  it('fills its three rings over the rounds, in thirds', () => {
    expect(stages(5)).toEqual([0, 1, 2, 2, 3]);
    expect(stages(3)).toEqual([0, 1, 2]);
    expect(stages(10)).toEqual([0, 1, 1, 1, 2, 2, 2, 3, 3, 3]);
  });

  it('skips rings when there are fewer rounds than rings', () => {
    expect(stages(2)).toEqual([0, 2]);
    expect(stages(1)).toEqual([0]);
  });

  it('only gets its arrow when the practice is complete', () => {
    expect(targetStage(5, 5, true)).toBe(4);
    expect(targetStage(12, 5, true)).toBe(4);
    // Rounds alone don't complete it: the lesson is marked done elsewhere.
    expect(targetStage(5, 5, false)).toBe(3);
  });
});

describe('progress through a practice', () => {
  it('moves forward with every answer, right or not', () => {
    expect(progressThrough(0, 10)).toEqual({ current: 1, total: 10, fraction: 0 });
    expect(progressThrough(1, 9)).toEqual({ current: 2, total: 10, fraction: 0.1 }); // right
    expect(progressThrough(2, 9)).toEqual({ current: 3, total: 11, fraction: 2 / 11 }); // missed: it comes back
    expect(progressThrough(11, 0)).toEqual({ current: 11, total: 11, fraction: 1 });
  });

  it('never goes backwards over a real practice', () => {
    let p = startPractice(lesson('alphabet-1'), LOOK_ALIKES, seeded(3));
    let last = progressThrough(0, p.queue.length);
    for (let i = 0; p.queue.length > 0 && i < 200; i++) {
      p = advance(p, i % 3 !== 0, lesson('alphabet-1'), LOOK_ALIKES, seeded(i));
      const now = progressThrough(p.correct + p.missed, p.queue.length);
      expect(now.fraction).toBeGreaterThan(last.fraction);
      expect(now.current).toBeGreaterThanOrEqual(last.current);
      last = now;
    }
    expect(last.fraction).toBe(1);
  });
});

describe('practice', () => {
  it('asks each letter three ways: name it, pick it by name, then type its transliteration', () => {
    const l = lesson('alphabet-1');
    for (let seed = 1; seed <= 20; seed++) {
      const p = startPractice(l, LOOK_ALIKES, seeded(seed));
      expect(p.total).toBe(12); // four letters, three ways each
      expect(p.queue.slice(0, 4).every((q) => q.direction === 'name')).toBe(true);
      expect(p.queue.slice(4, 8).every((q) => q.direction === 'letter')).toBe(true);
      expect(p.queue.slice(8).every((q) => q.direction === 'translit')).toBe(true);
      expect(p.queue[4].item).not.toBe(p.queue[3].item);
      expect(p.queue[8].item).not.toBe(p.queue[7].item);
    }
  });

  it('gives name and letter questions four options, and transliteration questions none: they are typed', () => {
    for (const l of alphabet.lessons)
      for (let seed = 1; seed <= 10; seed++) {
        let p = startPractice(l, LOOK_ALIKES, seeded(seed));
        // A missed question comes back the same way.
        if (p.queue.length > 0) p = advance(p, false, l, LOOK_ALIKES, seeded(seed));
        for (const q of p.queue) {
          if (q.direction === 'translit') expect(q.options).toEqual([]);
          else {
            expect(q.options).toHaveLength(OPTION_COUNT);
            expect(q.options).toContain(q.item);
          }
        }
      }
  });

  it('a review asks each letter once', () => {
    const review = lesson('alphabet-review');
    const p = startPractice(review, LOOK_ALIKES, seeded(7));
    expect(p.queue.map((q) => q.item.id).sort()).toEqual(review.practiceItems.map((i) => i.id).sort());
  });

  it('brings a missed question back a few questions later, and ends when every question is right', () => {
    const l = lesson('alphabet-2');
    const random = seeded(3);
    let p = startPractice(l, LOOK_ALIKES, random);
    const missed = p.queue[0];
    p = advance(p, false, l, LOOK_ALIKES, random);
    expect(p.missed).toBe(1);
    expect(p.queue).toHaveLength(p.total);
    expect(p.queue[RETRY_GAP].item).toBe(missed.item);
    expect(p.queue[RETRY_GAP].direction).toBe(missed.direction);

    let steps = 0;
    while (p.queue.length > 0 && steps++ < 100) p = advance(p, true, l, LOOK_ALIKES, random);
    expect(p.queue).toHaveLength(0);
    expect(p.correct).toBe(p.total);
  });
});

describe('typed transliteration of a letter', () => {
  const l = lesson('alphabet-3'); // knows ב, ו, ח and י, all checked here
  const known = l.known.map((k) => ({ letter: k.id, name: k.name, translit: k.translit, also: k.also }));
  const item = (letter: string) => l.known.find((k) => k.id === letter)!;

  it("is right when it's the letter's transliteration, whatever the case or the apostrophe", () => {
    expect(isRight(letterWord(item('ב')), 'V')).toBe(true);
    expect(isRight(letterWord(item('ב')), 'b')).toBe(true); // ב is b or v
    expect(isRight(letterWord(item('ו')), 'v')).toBe(true); // ב and ו are both v
    expect(isRight(letterWord(item('ו')), 'b')).toBe(false);
    expect(isRight(letterWord(item('א')), '’')).toBe(true);
    expect(isRight(letterWord(item('ח')), 'ḥ')).toBe(true);
    expect(isRight(letterWord(item('ג')), 'd')).toBe(false);
  });

  it("spots a letter's name typed instead, and vowels, so they can try again", () => {
    expect(typedName('Bet', l.known)?.id).toBe('ב');
    expect(typedName('alef', l.known)?.id).toBe('א');
    expect(typedName('v', l.known)).toBeNull();
    expect(hasVowels('a')).toBe(true);
  });

  it("spots both of a letter's transliterations typed at once, so they can type just one", () => {
    for (const typed of ['b or v', 'B/V', 'v, b', 'b and v', 'b v', 'bv', 'vb', 'b-v']) expect(typedBoth(typed, item('ב')), typed).toBe(true);
    for (const typed of ['b', 'v', 'b or d', 'bb', 'bet', 'b or v or g']) expect(typedBoth(typed, item('ב')), typed).toBe(false);
    // A letter with one transliteration has no "both".
    expect(typedBoth('g or g', item('ג'))).toBe(false);
    expect(typedBoth("'", item('א'))).toBe(false);
  });

  it("spots an answer too long to be any letter's transliteration", () => {
    for (const typed of ['aleph', 'silent', 'beth', 'xyz']) expect(tooLongForLetter(typed, l.known), typed).toBe(true);
    for (const typed of ['b', "'", 'kh', ' g ', 'zz']) expect(tooLongForLetter(typed, l.known), typed).toBe(false);
  });

  it("lets every letter's name be checked, so it gets the note about names", () => {
    for (const k of l.known) expect(tooLongForLetter(k.name, l.known), k.name).toBe(false);
    for (const typed of ['bet', 'Gimel', 'he']) expect(tooLongForLetter(typed, l.known), typed).toBe(false);
  });


  it('calls a look-alike a near miss, and Yod typed as an apostrophe', () => {
    expect(findMixUp(letterWord(item('ח')), 'h', known, LOOK_ALIKES)?.readAs.letter).toBe('ה');
    expect(findShapeReadings(letterWord(item('י')), "'")).not.toBeNull();
  });
});

describe('quick check after a letter page', () => {
  const items = lesson('alphabet-1').items;
  const item = (letter: string) => items.find((i) => i.id === letter)!;

  it('asks for a letter by its name, then, if it has two transliterations, one and then the other', () => {
    expect(checkSteps(item('ג'))).toEqual(['letter']);
    expect(checkSteps(item('ב'))).toEqual(['letter', 'one', 'other']);
    expect(nextCheckStep(item('ב'), 'letter')).toBe('one');
    expect(nextCheckStep(item('ב'), 'one')).toBe('other');
    expect(nextCheckStep(item('ב'), 'other')).toBeNull();
    expect(nextCheckStep(item('ג'), 'letter')).toBeNull();
  });

  it('every letter with two sounds in the course gets the typed steps', () => {
    const twoSounds = allLessons.flatMap((l) => l.items).filter((i) => checkSteps(i).includes('one'));
    expect(twoSounds.map((i) => i.id)).toEqual(['ב', 'כ', 'פ', 'ש']);
  });

  it('takes either transliteration first, then only the other', () => {
    const bet = item('ב');
    expect(readingsLeft(bet, 'one')).toEqual(['b', 'v']);
    expect(readingsLeft(bet, 'other', 'v')).toEqual(['b']);
    expect(readingsLeft(bet, 'other', 'B')).toEqual(['v']); // as typed, any case
  });

  it('spots the first one typed again, so they can try again', () => {
    expect(isSameAsFirst(' V ', 'v')).toBe(true);
    expect(isSameAsFirst('b', 'v')).toBe(false);
    expect(isSameAsFirst('b', undefined)).toBe(false);
  });
});

describe('sounds practice', () => {
  const fixingSpelling = lesson('fixing-spelling');
  const sounds = fixingSpelling.exercises.at(-1)?.at(-1);
  if (sounds?.kind !== 'sounds') throw new Error('Fixing Outdated Spelling ends without a sounds practice');
  const { items } = sounds;
  const byName = (name: string) => items.find((i) => i.name === name)!;

  it('ends Fixing Outdated Spelling, asking for both sounds of Shin, Bet, Pe and Kaf as first taught', () => {
    expect(items.map((i) => [i.id, i.name, soundsOf(i)])).toEqual([
      ['ש', 'Shin', ['sh', 's']],
      ['ב', 'Bet', ['b', 'v']],
      ['פ', 'Pe', ['p', 'f']],
      ['כ', 'Kaf', ['k', 'kh']],
    ]);
  });

  it("offers a letter's two sounds and two of the other letters'", () => {
    for (let seed = 1; seed <= 20; seed++) {
      for (const item of items) {
        const options = soundOptions(item, items, seeded(seed));
        expect(options).toHaveLength(SOUND_OPTIONS);
        expect(new Set(options).size).toBe(SOUND_OPTIONS);
        expect(options).toEqual(expect.arrayContaining(soundsOf(item)));
        const others = items.filter((i) => i !== item).flatMap(soundsOf);
        for (const o of options.filter((o) => !soundsOf(item).includes(o))) expect(others).toContain(o);
      }
    }
  });

  it('marks both sounds right, one a near miss, and neither a miss, in any order', () => {
    const shin = byName('Shin');
    expect(markSounds(shin, ['s', 'sh'])).toBe('right');
    expect(markSounds(shin, ['sh', 'kh'])).toBe('close');
    expect(markSounds(shin, ['b', 'kh'])).toBe('miss');
  });

  it('says whose sound a wrong pick is', () => {
    expect(soundOwner('kh', items)?.name).toBe('Kaf');
    expect(soundOwner('f', items)?.name).toBe('Pe');
  });

  it('asks every letter once, and brings a missed one back a few questions later', () => {
    const practice = startSoundsPractice(items, seeded(3));
    expect(practice.queue.map((q) => q.item.id).sort()).toEqual(items.map((i) => i.id).sort());
    const missed = practice.queue[0].item;
    const after = advanceSounds(practice, false, items, seeded(4));
    expect(after.queue).toHaveLength(items.length);
    expect(after.queue[RETRY_GAP].item).toBe(missed);
    expect(after.missed).toBe(1);
    const right = advanceSounds(after, true, items);
    expect(right.queue).toHaveLength(items.length - 1);
    expect(right.correct).toBe(1);
  });

  it('refuses a letter without two sounds', () => {
    const withSounds = (letters: string[]) =>
      course.map((d) => ({
        ...d,
        sections: d.sections.map((sub) => ({
          ...sub,
          lessons: sub.lessons.map((l) => (l.id === 'fixing-spelling' ? { ...l, exercises: [[{ kind: 'sounds' as const, source: l.intro, letters }]] } : l)),
        })),
      }));
    expect(() => buildCourse(withSounds(['ב', 'ד']), courseLetters, vowels)).toThrow(/ד \(Dalet\) has one sound/);
    expect(() => buildCourse(withSounds(['ב', nfc('שׁ')]), courseLetters, vowels)).toThrow(/has one sound/);
    expect(() => buildCourse(withSounds(['ב', 'כ']), courseLetters, vowels)).not.toThrow();
  });
});

describe('the a vowels', () => {
  const a = lesson('a-vowels');
  const byLetter = new Map(courseLetters.map((l) => [nfc(l.letter), l]));
  const patah = vowels.find((v) => v.name === 'Patah')!;
  const on = (form: string) => syllablesOf(patah, byLetter).find((x) => x.form === nfc(form))!;

  it('teaches Kamats, Patah and Hataf patah, each on Alef, all read a', () => {
    expect(a.kind).toBe('vowels');
    expect(a.requires).toBe('transliteration');
    expect(a.items.map((i) => i.name)).toEqual(['Kamats', 'Patah', 'Hataf patah']);
    for (const item of a.items) {
      expect(item.carrier).toBe('א');
      expect(item.translit).toBe('a');
      expect(item.hebrewName).not.toBe('');
      expect(item.tip.text.trim()).not.toBe('');
    }
    // Each Hebrew name starts with its own vowel mark: קָמָץ, פַּתַח, חֲטַף פַּתַח.
    for (const item of a.items) expect(Array.from(item.hebrewName.normalize('NFD')).slice(1, 4)).toContain(item.id);
    expect(lessonPageCount(a)).toBe(5);
  });

  it('takes its wrong answers from the vowel marks, and keeps them out of the letters', () => {
    expect(a.known).toHaveLength(11);
    expect(a.known.every((k) => k.carrier === 'א')).toBe(true);
    for (const l of allLessons) if (l.kind !== 'vowels' && l.id !== 'vowel-review') expect(l.known.some((k) => k.carrier)).toBe(false);
    for (let seed = 1; seed <= 20; seed++) {
      for (const item of a.items) {
        const options = chooseOptions(item, a.known, LOOK_ALIKES, seeded(seed));
        expect(options).toHaveLength(OPTION_COUNT);
        expect(options).toContain(item);
      }
    }
  });

  it('checks each vowel mark by its name, then its length: no typed steps, as each reads one way, and no quality, as they share one', () => {
    expect(a.qualities).toEqual([]);
    expect(a.items.every((i) => i.quality === undefined)).toBe(true);
    for (const item of a.items) expect(checkSteps(item)).toEqual(['letter', 'length']);
    expect(a.items.map((i) => i.length)).toEqual(['long', 'short', 'reduced']);
  });

  it('asks each vowel mark four ways: its name, by its name, its length, then on a letter it goes on', () => {
    const practice = startPractice(a, LOOK_ALIKES, seeded(3));
    expect(practice.queue).toHaveLength(12);
    // No quality round: they're all a.
    expect(practice.queue.map((q) => q.direction)).toEqual(VOWEL_DIRECTIONS.filter((d) => d !== 'quality').flatMap((d) => [d, d, d]));
    for (const q of practice.queue.filter((q) => q.direction === 'length')) {
      expect(q.options).toEqual([]);
      expect(choicesOf(q)).toEqual(['long', 'short', 'reduced']);
      expect(answerOf(q)).toBe(q.item.length);
    }
    for (const q of practice.queue) {
      if (q.direction !== 'translit') {
        expect(q.syllable).toBeUndefined();
        continue;
      }
      expect(q.syllable).toBeDefined();
      expect(q.syllable!.form.normalize('NFD')).toContain(q.item.id);
      if (q.item.name === 'Hataf patah') expect(['א', 'ה', 'ח', 'ע']).toContain(stripPoints(q.syllable!.letterForm));
    }
  });

  it('keeps the same syllable when a missed one comes back', () => {
    const practice = startPractice(a, LOOK_ALIKES, seeded(5));
    const at = practice.queue.findIndex((q) => q.syllable);
    const queue = [...practice.queue.slice(at), ...practice.queue.slice(0, at)];
    const after = advance({ ...practice, queue }, false, a, LOOK_ALIKES, seeded(6));
    expect(after.queue.find((q) => q.item === queue[0].item && q.direction === 'translit')!.syllable).toBe(queue[0].syllable);
  });

  it('makes a syllable on every letter a mark goes on: ב כ פ both ways, ש as Shin and Sin', () => {
    expect(syllablesOf(patah, byLetter)).toHaveLength(22 + 4);
    expect(syllablesOf(vowels.find((v) => v.name === 'Hataf patah')!, byLetter).map((x) => x.translit)).toEqual(['a', 'ha', 'ẖa', 'a']);
  });

  it('reads a syllable as the letter, as written, then its vowel', () => {
    expect(syllableReadings(on('בַּ'))).toEqual(['ba']);
    expect(syllableReadings(on('בַ'))).toEqual(['va']);
    expect(syllableReadings(on('אַ'))).toEqual(['a', "'a"]); // silent at the start, or the ' it has in a word
    expect(isSyllableRight(on('שַׁ'), 'Sha')).toBe(true);
    expect(isSyllableRight(on('חַ'), 'ḥa')).toBe(true);
    expect(isSyllableRight(on('בַּ'), 'va')).toBe(false);
  });

  it('sends back just the letter, just the vowel, or a name: the task, not the syllable', () => {
    const ba = on('בַּ');
    expect(syllableSlip(ba, 'b', a.known)).toBe('no-vowel');
    expect(syllableSlip(ba, 'a', a.known)).toBe('no-letter');
    expect(syllableSlip(ba, 'patah', a.known)).toBe('name');
    expect(syllableSlip(ba, 'Bet', a.known)).toBe('name');
    expect(syllableSlip(ba, 'ba', a.known)).toBeNull();
    expect(syllableSlip(ba, 'be', a.known)).toBeNull();
    // On a silent letter the vowel is the whole answer.
    expect(syllableSlip(on('אַ'), "'", a.known)).toBe('no-vowel');
    expect(syllableSlip(on('אַ'), 'a', a.known)).toBeNull();
  });

  it('calls it close when the letter is right and the vowel not, or the letter is a look-alike', () => {
    const letters = syllablesOf(patah, byLetter).map(syllableLetter);
    const miss = (form: string, answer: string) => syllableMiss(on(form), answer, letters, LOOK_ALIKES);
    expect(miss('בַּ', 'be')).toMatchObject({ letterRight: true, vowelRight: false });
    expect(isNearSyllable(miss('בַּ', 'be'))).toBe(true);
    expect(isNearSyllable(miss('בַּ', 'bo'))).toBe(true);
    // Vet read as Khaf, its look-alike
    const kh = miss('בַ', 'kha');
    expect(kh).toMatchObject({ letterRight: false, vowelRight: true });
    expect(kh.mixUp?.readAs.name).toBe('Khaf');
    expect(isNearSyllable(kh)).toBe(true);
    // On a silent letter, the vowel is all there is to get wrong
    expect(miss('אַ', 'o')).toMatchObject({ letterRight: true, vowelRight: false });
    expect(miss('אַ', 'mo')).toMatchObject({ letterRight: false, vowelRight: false });
    // Not a look-alike, or both wrong
    expect(isNearSyllable(miss('בַּ', 'ma'))).toBe(false);
    expect(isNearSyllable(miss('בַּ', 'mo'))).toBe(false);
  });
});

describe('the i and e vowels', () => {
  const ie = lesson('i-e-vowels');

  it('teaches Hirik, then the e vowels, each on Alef', () => {
    expect(ie.kind).toBe('vowels');
    expect(ie.requires).toBe('transliteration');
    expect(ie.items.map((i) => i.name)).toEqual(['Hirik', 'Tsere', 'Seggol', 'Hataf seggol']);
    expect(ie.items.map((i) => i.translit)).toEqual(['i', 'e', 'e', 'e']);
    expect(ie.items.map((i) => i.length)).toEqual(['short', 'long', 'short', 'reduced']);
    for (const item of ie.items) {
      expect(item.carrier).toBe('א');
      expect(item.tip.text.trim()).not.toBe('');
    }
    expect(lessonPageCount(ie)).toBe(6);
  });

  it('has two qualities to tell apart, in the order they are taught', () => {
    expect(ie.qualities).toEqual(['i', 'e']);
    expect(ie.items.map((i) => i.quality)).toEqual(['i', 'e', 'e', 'e']);
    // Only the lesson's own vowel marks carry a quality; the wrong answers don't need one.
    expect(ie.known.filter((k) => k.quality)).toHaveLength(4);
  });

  it('checks each vowel mark by its name, then its quality, then its length', () => {
    for (const item of ie.items) {
      expect(checkSteps(item)).toEqual(['letter', 'quality', 'length']);
      expect(nextCheckStep(item, 'letter')).toBe('quality');
      expect(nextCheckStep(item, 'quality')).toBe('length');
      expect(nextCheckStep(item, 'length')).toBeNull();
    }
  });

  it("asks a round on quality, offering the lesson's qualities, before the length round", () => {
    const practice = startPractice(ie, LOOK_ALIKES, seeded(4));
    expect(practice.queue).toHaveLength(4 * VOWEL_DIRECTIONS.length);
    expect(practice.queue.map((q) => q.direction)).toEqual(VOWEL_DIRECTIONS.flatMap((d) => [d, d, d, d]));
    for (const q of practice.queue.filter((q) => q.direction === 'quality')) {
      expect(q.options).toEqual([]);
      expect(choicesOf(q)).toEqual(['i', 'e']);
      expect(answerOf(q)).toBe(q.item.quality);
    }
  });

  it('keeps the choices when a missed quality question comes back', () => {
    const practice = startPractice(ie, LOOK_ALIKES, seeded(7));
    const at = practice.queue.findIndex((q) => q.direction === 'quality');
    const queue = [...practice.queue.slice(at), ...practice.queue.slice(0, at)];
    const after = advance({ ...practice, queue }, false, ie, LOOK_ALIKES, seeded(8));
    const back = after.queue.find((q) => q.item === queue[0].item && q.direction === 'quality')!;
    expect(choicesOf(back)).toEqual(['i', 'e']);
  });

  it('agrees with the vowel-groups demo on every quality', () => {
    for (const v of vowels.filter((v) => v.kind !== 'vowel letter' && v.vowelClass)) expect(VOWEL_GROUPS[v.name].quality).toBe(v.vowelClass!.toLowerCase());
  });
});

describe('the o and u vowels', () => {
  const ou = lesson('o-u-vowels');

  it('teaches Holam, Hataf kamats and Kubbuts, each on Alef, with o and u to tell apart', () => {
    expect(ou.kind).toBe('vowels');
    expect(ou.requires).toBe('transliteration');
    expect(ou.items.map((i) => i.name)).toEqual(['Holam', 'Hataf kamats', 'Kubbuts']);
    expect(ou.items.map((i) => i.translit)).toEqual(['o', 'o', 'u']);
    expect(ou.items.map((i) => i.length)).toEqual(['long', 'reduced', 'short']);
    expect(ou.qualities).toEqual(['o', 'u']);
    expect(ou.items.map((i) => i.quality)).toEqual(['o', 'o', 'u']);
    for (const item of ou.items) {
      expect(item.carrier).toBe('א');
      expect(item.tip.text.trim()).not.toBe('');
      expect(checkSteps(item)).toEqual(['letter', 'quality', 'length']);
    }
    expect(lessonPageCount(ou)).toBe(5);
  });

  it('asks every round, quality included, and reads Hataf kamats only on the gutturals', () => {
    const practice = startPractice(ou, LOOK_ALIKES, seeded(2));
    expect(practice.queue.map((q) => q.direction)).toEqual(VOWEL_DIRECTIONS.flatMap((d) => [d, d, d]));
    for (const q of practice.queue.filter((q) => q.direction === 'quality')) expect(choicesOf(q)).toEqual(['o', 'u']);
    for (const q of practice.queue.filter((q) => q.syllable && q.item.name === 'Hataf kamats')) expect(['א', 'ה', 'ח', 'ע']).toContain(stripPoints(q.syllable!.letterForm));
    // Holam never goes on Vav: that's Holam vav, a vowel letter.
    expect(ou.syllables[ou.items[0].id].some((x) => stripPoints(x.letterForm) === 'ו')).toBe(false);
    // Nor on Sin, whose dot would hide it: only on Shin.
    expect(ou.syllables[ou.items[0].id].filter((x) => stripPoints(x.letterForm) === 'ש').map((x) => x.card.name)).toEqual(['Shin']);
    expect(ou.syllables[ou.items[2].id].filter((x) => stripPoints(x.letterForm) === 'ש').map((x) => x.card.name)).toEqual(['Shin', 'Sin']);
  });
});

describe('Sheva', () => {
  const sheva = lesson('sheva');
  const byLetter = new Map(courseLetters.map((l) => [nfc(l.letter), l]));
  const on = (form: string) => syllablesOf(vowels.find((v) => v.name === 'Sheva')!, byLetter).find((x) => x.form === nfc(form))!;

  it('comes last of the vowels lessons and teaches Sheva alone, with no quality to ask', () => {
    expect(sheva.kind).toBe('vowels');
    expect(sheva.requires).toBe('transliteration');
    expect(sheva.items.map((i) => i.name)).toEqual(['Sheva']);
    expect(sheva.items[0].translit).toBe('e');
    expect(sheva.items[0].tip.text.trim()).not.toBe('');
    expect(sheva.qualities).toEqual([]);
    expect(checkSteps(sheva.items[0])).toEqual(['letter', 'length']);
    expect(lessonPageCount(sheva)).toBe(3);
  });

  it('asks a true/false quiz on its intro, before the vowel card', () => {
    expect(sheva.exercises).toHaveLength(1);
    const [quiz] = sheva.exercises[0];
    expect(quiz.kind).toBe('quiz');
    expect(quiz.kind === 'quiz' && quiz.questions.length).toBe(5);
    expect(pageOf(sheva, { name: 'exercise', page: 0 })).toBe(1);
  });

  it('reads a Sheva as vocal, and sends back just the letter, its silent reading', () => {
    expect(syllableReadings(on('בְּ'))).toEqual(['be']);
    expect(syllableSlip(on('בְּ'), 'b', sheva.known)).toBe('silent-sheva');
    expect(syllableSlip(on('בְּ'), 'be', sheva.known)).toBeNull();
    // Not on א ה ח ע, where a Sheva is silent: a vocal one there is a hataf vowel.
    expect(sheva.syllables[sheva.items[0].id].map((x) => stripPoints(x.letterForm)).filter((l) => ['א', 'ה', 'ח', 'ע'].includes(l))).toEqual([]);
  });
});

describe('Vowel Marks section', () => {
  it('runs from Vowel Marks through the vowels lessons, their review, Sight Reading Vowels and Vowel Mark Exceptions to Sight Reading Vowels 2', () => {
    expect(sections[1].sections[3].lessons.map((l) => l.id)).toEqual(['vowel-marks', 'a-vowels', 'i-e-vowels', 'o-u-vowels', 'sheva', 'vowel-review', 'sight-reading-vowels', 'exceptions', 'sight-reading-vowels-2']);
  });
});

describe('Review: Vowel Marks', () => {
  const review = lesson('vowel-review');

  it('opens with the vowel chart of all eleven marks', () => {
    expect(review.exercises).toHaveLength(1);
    const [chart] = review.exercises[0];
    expect(chart.kind).toBe('chart');
    if (chart.kind !== 'chart') return;
    expect(chart.marks).toEqual(review.practiceItems.map((i) => i.name));
    expect(chart.source.text.trim()).not.toBe('');
    expect(pageWays(review, 0, false, false)).toEqual({ main: 'ask', other: null });
  });

  it('names all eleven vowel marks, then reads all eleven on a letter', () => {
    expect(review.kind).toBe('review');
    expect(review.review).toBe(true);
    expect(review.items).toEqual([]);
    expect(review.practiceItems.map((i) => i.name)).toEqual(['Kamats', 'Patah', 'Hataf patah', 'Hirik', 'Tsere', 'Seggol', 'Hataf seggol', 'Holam', 'Hataf kamats', 'Kubbuts', 'Sheva']);
    expect(review.asks).toEqual(['name', 'translit']);
    expect(review.everyWay).toBe(true);
    expect(review.known).toHaveLength(11);
    for (let seed = 1; seed <= 20; seed++) {
      const practice = startPractice(review, LOOK_ALIKES, seeded(seed));
      expect(practice.queue.map((q) => q.direction)).toEqual([...Array(11).fill('name'), ...Array(11).fill('translit')]);
      for (const round of [practice.queue.slice(0, 11), practice.queue.slice(11)]) {
        expect(new Set(round.map((q) => q.item.id)).size).toBe(11);
      }
      // Not the same mark twice in a row where the rounds meet.
      expect(practice.queue[11].item).not.toBe(practice.queue[10].item);
      for (const q of practice.queue) if (q.direction === 'translit') expect(q.syllable).toBeDefined();
    }
  });

  it('asks no quality of Sheva when a vowels review asks qualities', () => {
    const practice = startPractice({ ...review, asks: ['quality'] }, LOOK_ALIKES, seeded(3));
    expect(practice.queue).toHaveLength(10);
    expect(practice.queue.some((q) => q.item.name === 'Sheva')).toBe(false);
    for (const q of practice.queue) expect(choicesOf(q)).toEqual(review.qualities);
  });

  it('gives every vowel mark but Sheva its quality, and leaves the letters reviews alone', () => {
    for (const item of review.practiceItems) expect(item.quality === undefined).toBe(item.name === 'Sheva');
    expect(lesson('letter-variants-review').practiceItems.some((i) => i.carrier)).toBe(false);
  });
});
