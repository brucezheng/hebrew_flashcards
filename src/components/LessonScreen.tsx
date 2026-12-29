import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { speaker } from '../audio/speaker';
import { soundKey, VOWEL_SOUNDS, vowelSoundFiles } from '../data/vowelSounds';
import {
  advance,
  answerOf,
  choicesOf,
  advanceSounds,
  chooseOptions,
  exerciseLesson,
  isNearSyllable,
  isSameAsFirst,
  isSyllableRight,
  lessonParts,
  letterWord,
  markSounds,
  nextCheckStep,
  pageOf,
  pageWays,
  placeAt,
  progressThrough,
  readingsLeft,
  soundOwner,
  soundsOf,
  startPractice,
  startSoundsPractice,
  syllableLetter,
  syllableMiss,
  syllableReadings,
  syllableSlip,
  targetStage,
  tooLongForLetter,
  typedBoth,
  typedName,
  type CheckStep,
  type Lesson,
  type LessonItem,
  type PageWay,
  type Practice,
  type Question,
  type TaughtLetter,
} from '../engine/lessons';
import type { Syllable } from '../engine/vowelMarks';
import { answerQuiz, startQuiz, type Quiz, type TrueFalse } from '../engine/quiz';
import {
  areLookAlikes,
  findMixUp,
  findShapeReadings,
  hasVowels,
  isRight,
  isVowelLetter,
  lookAlikeKey,
  perMinute,
  normalizeAnswer,
  roundPlan,
  readingRank,
  readingsOf,
  specialCharacters,
  startLetterPractice,
  startPageWords,
  startWordPractice,
  wordsInRound,
  type Reading,
  type WordLetter,
  type WordPractice,
} from '../engine/words';
import type { PracticeRecord } from '../engine/storage';
import type { Copy, Direction, VowelLength, VowelQuality } from '../engine/types';
import type { ReviewAt } from '../engine/review';
import type { SessionKind } from '../engine/sessions';
import type { StreakChange, StreakState } from '../engine/streak';
import { hasHet } from '../engine/hetShortcut';
import { useGoingBack } from '../router/router';
import { findCopy, ui, type UiKey } from '../copy/content';
import { EditOnly } from '../copy/editor';
import { CopyHeading, Markdown, RichText } from '../copy/Markdown';
import { pageHeadingProblem } from '../data/course';
import { He, ItemGlyph, PlayButton } from './Hebrew';
import { LessonFooter, LessonProgress } from './LessonProgress';
import { LetterRow, LetterRows, LookAlikeNote } from './LetterRows';
import { LetterChart } from './LetterChart';
import { PracticeStats } from './PracticeStats';
import { VersesRead } from './VersesRead';
import { READER_REQUIRES } from '../engine/bibleReader';
import { PracticeTarget } from './PracticeTarget';
import { Confetti } from './Confetti';
import { useUnlockAll } from './DevChips';
import { StreakUp } from './Streak';
import { PhraseReadingSession } from './PhraseReading';
import { AutoPlayCard, SyllableReadingSession } from './SyllableReading';
import { OpenClosedSession, ownKey, SyllableSplitSession } from './SyllableSplit';
import { phraseRound, startPhrasePractice, versesRead, type ReadTogether } from '../engine/phraseReading';
import { pickSlides, SPLIT_ROUND_SIZE, splitRound, splitWord } from '../engine/syllables';
import { DoubledOrNotSession, VocalOrSilentSession } from './DoubledOrNot';
import { lengthLabel, QualityLabel, TeachCard } from './TeachCard';
import { AnswerOption, CompareTiles, FeedbackSheet, optionState, Question as QuestionBody, QuestionRun, TileFigure, type Feedback as SheetFeedback, type OptionState } from './Question';
import { isTabbedButton, isTypingTarget } from './keys';
import { Translit, Translits } from './Translit';
import { VowelChartSort } from './VowelChartSort';
import { feedbackHead, TranslitAnswer, YodNote } from './TranslitAnswer';
import { WordPracticeSession } from './WordPractice';
import { useScrollTop } from './useScrollTop';

/** Where a letter's quick check is: its step, and at 'other', the transliteration typed at 'one'. */
interface CheckAt {
  step: CheckStep;
  first?: string;
}

type Phase =
  | { name: 'intro' }
  | { name: 'page'; index: number }
  /** A letter's page. `resume`: back here after a miss in its quick check, which picks up where it was. */
  | { name: 'teach'; index: number; resume?: CheckAt }
  /** Straight after a letter's page (in a completed lesson, only when asked for): pick that letter by its name, then type its transliterations if it has two (see checkSteps). */
  | ({ name: 'check'; index: number } & CheckAt)
  | { name: 'ready' }
  /** `at`: the page it was started from, which keeps its address. */
  | { name: 'practice'; at: number }
  /** Words lessons: type words' transliterations. `run` gives each round fresh words. */
  | { name: 'words'; run: number }
  /**
   * Reading lessons: what a page asks straight after it (0 is the first page):
   * true/false questions, a letters practice or sight reading, the page's
   * `index`th. `run` gives sight reading a fresh start each time.
   */
  | { name: 'exercise'; page: number; index: number; run: number }
  /** Words lessons: the reading the round just done had, and where its speed ranks (see readingRank). */
  | { name: 'done'; at: number; reading?: Reading; rank?: number | null };

interface Props {
  lesson: Lesson;
  next?: Lesson;
  lookAlikes: string[][];
  autoPlay: boolean;
  onComplete: (lessonId: string) => void;
  /** Words lessons: rounds done so far, and the words to bring back. */
  practice?: PracticeRecord;
  /** Whether the lesson has been completed (now or before). */
  completed: boolean;
  /** Words lessons: a round is over, with the reading it had. Counting it (and completing the lesson) is up to the caller. */
  onRound: (lessonId: string, reading: Reading) => void;
  /** A lesson or round was finished (the end screen is up). Returns how the streak changed just now, if it did. */
  onPractice: (kind: SessionKind, details?: SessionDetails) => StreakChange;
  /** The streak, as the header shows it. */
  streak: StreakState;
  onOpen: (lessonId: string) => void;
  onExit: () => void;
  /** The page in the address (1 is the intro): the lesson opens on it, and follows it on Back and Forward. */
  page: number;
  /** The lesson moved to another page: give it that address. */
  onPage: (page: number) => void;
  /** The lesson review (dev tools only): open at this screen instead of `page`. */
  review?: ReviewAt;
  /** A reading practice: what all the reading practices have read between them, this round included once it's counted. */
  together?: ReadTogether;
}

/** What's known about a finished lesson or round, beyond what it was. */
export interface SessionDetails {
  durationMs?: number;
  words?: number;
}

export function LessonScreen({ lesson, next, lookAlikes, autoPlay, onComplete, practice: record, completed, onRound, onPractice, streak, onOpen, onExit, page, onPage, review, together }: Props) {
  const [phase, setPhase] = useState<Phase>(() => placeAt(lesson, page));
  // The page on screen and the address agree. Back or Forward to another page's
  // address shows that page, leaving a quiz, quick check or practice in
  // progress: in this same render, so that page and the scroll App.tsx puts
  // back for it arrive together. Not while a Back is still on its way, though:
  // the address it's passing through isn't where it's going.
  const [followed, setFollowed] = useState(page);
  const goingBack = useGoingBack();
  if (page !== followed && !goingBack) {
    setFollowed(page);
    if (pageOf(lesson, phase) !== page) setPhase(placeAt(lesson, page));
  }
  // Moving to another page here opens its address.
  const onScreen = pageOf(lesson, phase);
  useEffect(() => {
    if (onScreen !== page) onPage(onScreen);
  }, [onScreen]);
  // Each page, letter, check and end screen is a page of its own: open it at the top.
  useScrollTop(JSON.stringify(phase));
  /** How finishing just now changed the streak; the end screen shows it. */
  const [streakUp, setStreakUp] = useState<StreakChange | null>(null);
  /** When this lesson was opened (or opened again), for how long it took. */
  const openedAt = useRef(Date.now());
  /**
   * The end screen, on the page the lesson finished on. Words lessons are done
   * round after round: each is a session, and its reading says how long it
   * took and how many words it had.
   */
  const showDone = (done: { reading?: Reading; rank?: number | null } = {}) => {
    setStreakUp(
      lesson.kind === 'words'
        ? onPractice('round', done.reading && { durationMs: done.reading.ms, words: done.reading.words })
        : onPractice('lesson', { durationMs: Date.now() - openedAt.current }),
    );
    setPhase({ name: 'done', at: pageOf(lesson, phase), ...done });
  };
  const [practice, setPractice] = useState<Practice | null>(null);
  const [chosen, setChosen] = useState<string | null>(null);
  /** A typed transliteration, as submitted; null while still typing. */
  const [typed, setTyped] = useState<string | null>(null);
  // Reading lessons: what the page just read asks. Letters and vowels lessons: the intro's quiz.
  const exercise = phase.name === 'exercise' ? (lesson.exercises[phase.page][phase.index] ?? null) : null;
  const pageQuiz = exercise?.kind === 'quiz' ? exercise : null;
  /** A page's letters practice, as a lesson of its own: the practice below asks about these letters only. */
  const pageLetters = useMemo(() => (exercise?.kind === 'letters' ? exerciseLesson(lesson, exercise.items) : null), [lesson, exercise]);
  /** The lesson the practice is about: the page's letters, or the lesson's. */
  const practiced = pageLetters ?? lesson;
  // Reading lessons' true/false quiz.
  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [tfChosen, setTfChosen] = useState<boolean | null>(null);
  const tfQuestion = quiz && pageQuiz ? pageQuiz.questions[quiz.queue[0]] : undefined;
  const [checkQuestion, setCheckQuestion] = useState<Question | null>(null);
  const [wordRuns, setWordRuns] = useState(0);
  const question =
    phase.name === 'practice' || pageLetters
      ? practice?.queue[0]
      : phase.name === 'check' && (phase.step === 'letter' || phase.step === 'quality' || phase.step === 'length')
        ? (checkQuestion ?? undefined)
        : undefined;
  /** A quick check's typed step: one of a letter's two transliterations, or the other. */
  const soundCheck =
    phase.name === 'check' && (phase.step === 'one' || phase.step === 'other')
      ? { index: phase.index, step: phase.step, first: phase.first }
      : null;

  /** `from`: the lesson review, starting at the first question of that kind. */
  const beginPractice = (from?: Direction) => {
    if (lesson.kind === 'words') {
      setPhase({ name: 'words', run: wordRuns });
      setWordRuns(wordRuns + 1);
      return;
    }
    setPractice(startPractice(lesson, lookAlikes, Math.random, from));
    setChosen(null);
    setTyped(null);
    setPhase({ name: 'practice', at: pageOf(lesson, phase) });
  };

  /**
   * Reading lessons: the pages whose ask this time through went past (see
   * pageWays). Going back and doing what a page asks takes it off again.
   */
  const [skippedPages, setSkippedPages] = useState<ReadonlySet<number>>(new Set());
  const skippedAsk = skippedPages.size > 0;

  /**
   * Reading lessons: the end. A time through that skipped what a page asks
   * (only offered for testing, see pageWays) just leaves: the lesson isn't
   * marked complete, so testing changes no progress.
   */
  const finishReading = (skipped = skippedAsk) => {
    if (skipped) return onExit();
    onComplete(lesson.id);
    showDone();
  };

  /**
   * Reading lessons: the page after page `page` (0 is the first page), or the end of the lesson.
   * Letters and vowels lessons: after the intro's quiz, the first letter's page.
   */
  const pageAfter = (page: number, skipped = skippedAsk) => {
    if (lesson.kind !== 'reading') return lesson.items.length > 0 ? setPhase({ name: 'teach', index: 0 }) : beginPractice();
    if (page < lesson.pages.length) setPhase({ name: 'page', index: page });
    else finishReading(skipped);
  };

  /** Reading lessons: past what page `page` asks, straight to the page after it. */
  const skipPast = (page: number) => {
    setSkippedPages(new Set([...skippedPages, page]));
    pageAfter(page, true);
  };

  /** Reading lessons: done reading page `page`. What it asks comes next, if it asks anything. */
  const finishPage = (page: number) => beginExercise(page, 0);

  /** Reading lessons: page `page`'s main way on (Enter) and the other, if any (see pageWays). */
  const unlockAll = useUnlockAll();
  const ways = (page: number) => pageWays(lesson, page, completed, import.meta.env.DEV || unlockAll);

  /** Reading lessons: on from page `page` by `way`. Going on past something the page asks skips it. */
  const goOn = (page: number, way: PageWay) => {
    if (way === 'ask' || !lesson.exercises[page][0]) finishPage(page);
    else skipPast(page);
  };

  /** Done reading page `page`: its main way on. */
  const leavePage = (page: number) => goOn(page, ways(page).main);

  /** Reading lessons: page `page`'s `index`th exercise, or once they're all done, the next page. `from`: as for beginPractice. */
  const beginExercise = (page: number, index: number, from?: Direction) => {
    const asks = lesson.exercises[page][index];
    if (!asks) {
      // Everything this page asks is done, so it no longer counts as skipped.
      const stillSkipped = new Set([...skippedPages].filter((p) => p !== page));
      setSkippedPages(stillSkipped);
      return pageAfter(page, stillSkipped.size > 0);
    }
    if (asks.kind === 'quiz') {
      setQuiz(startQuiz(asks.questions.length));
      setTfChosen(null);
    } else if (asks.kind === 'letters') {
      setPractice(startPractice(exerciseLesson(lesson, asks.items), lookAlikes, Math.random, from));
      setChosen(null);
      setTyped(null);
    }
    setPhase({ name: 'exercise', page, index, run: wordRuns });
    setWordRuns(wordRuns + 1);
  };

  const proceedQuiz = () => {
    if (phase.name !== 'exercise' || !quiz || !tfQuestion || tfChosen === null) return;
    const after = answerQuiz(quiz, tfChosen === tfQuestion.answer);
    setQuiz(after);
    setTfChosen(null);
    if (after.queue.length === 0) beginExercise(phase.page, phase.index + 1);
  };

  /** Letters lessons: the letter after letter `index`, or the summary. */
  const letterAfter = (index: number) => setPhase(index + 1 < lesson.items.length ? { name: 'teach', index: index + 1 } : { name: 'ready' });

  const forward = () => {
    if (phase.name === 'intro') {
      if (lesson.kind === 'reading' || lesson.exercises[0]?.[0]) leavePage(0);
      else if (lesson.items.length > 0) setPhase({ name: 'teach', index: 0 });
      else beginPractice();
    } else if (phase.name === 'page') {
      leavePage(phase.index + 1);
    } else if (phase.name === 'teach') {
      // A completed lesson goes straight on; its quick check is there if asked for.
      if (completed && !phase.resume) letterAfter(phase.index);
      else beginCheck(phase.index, phase.resume);
    } else if (phase.name === 'ready') {
      beginPractice();
    }
  };

  const back = () => {
    if (phase.name === 'page') setPhase(phase.index === 0 ? { name: 'intro' } : { name: 'page', index: phase.index - 1 });
    else if (phase.name === 'teach') setPhase(phase.index === 0 ? { name: 'intro' } : { name: 'teach', index: phase.index - 1 });
    else if (phase.name === 'ready') setPhase({ name: 'teach', index: lesson.items.length - 1 });
  };

  /**
   * A step of the quick check on the letter just taught: first ask for it by
   * its name (wrong answers prefer look-alikes), then, for a letter with two
   * transliterations, have them typed.
   */
  const beginCheck = (index: number, at: CheckAt = { step: 'letter' }) => {
    const item = lesson.items[index];
    setCheckQuestion(
      at.step === 'letter'
        ? { item, direction: 'letter', options: chooseOptions(item, lesson.known, lookAlikes) }
        : at.step === 'length'
          ? { item, direction: 'length', options: [] }
          : at.step === 'quality'
            ? { item, direction: 'quality', options: [], qualities: lesson.qualities }
            : null,
    );
    setChosen(null);
    setTyped(null);
    setPhase({ name: 'check', index, ...at });
  };

  /**
   * After a quick check step. Right: its next step, or the next letter (or the
   * summary). Wrong: back to the letter's page, and from there back to this step.
   */
  const finishCheckStep = (right: boolean) => {
    if (phase.name !== 'check') return;
    const item = lesson.items[phase.index];
    const at: CheckAt = { step: phase.step, first: phase.first };
    if (!right) return setPhase({ name: 'teach', index: phase.index, resume: at });
    const step = nextCheckStep(item, phase.step);
    if (step) return beginCheck(phase.index, { step, first: phase.step === 'one' && typed !== null ? normalizeAnswer(typed) : phase.first });
    setChosen(null);
    setTyped(null);
    setCheckQuestion(null);
    letterAfter(phase.index);
  };

  const proceedCheck = () => {
    if (phase.name !== 'check' || !checkQuestion || !chosen) return;
    finishCheckStep(chosen === answerOf(checkQuestion));
  };

  const proceedSoundCheck = () => {
    if (!soundCheck || typed === null) return;
    const item = lesson.items[soundCheck.index];
    finishCheckStep(readingsLeft(item, soundCheck.step, soundCheck.first).includes(normalizeAnswer(typed)));
  };

  const choose = (id: string) => {
    if (!question || chosen) return;
    setChosen(id);
    const sound = audioOf(question);
    if (autoPlay && sound) speaker.speak(sound);
  };

  const answerTyped = (answer: string) => {
    const item = question?.item ?? (soundCheck ? lesson.items[soundCheck.index] : undefined);
    if (!item || typed !== null) return;
    setTyped(answer);
    // A syllable's answer is how it reads, not the vowel mark's name.
    if (autoPlay && !question?.syllable) speaker.speak(item.hebrewName);
  };

  const proceed = () => {
    if (!practice || !question) return;
    const right =
      question.direction === 'translit'
        ? typed !== null && (question.syllable ? isSyllableRight(question.syllable, typed) : isRight(letterWord(question.item), typed))
        : chosen === answerOf(question);
    if (question.direction === 'translit' ? typed === null : !chosen) return;
    const after = advance(practice, right, practiced, lookAlikes);
    setPractice(after);
    setChosen(null);
    setTyped(null);
    if (after.queue.length > 0) return;
    // A page's practice leads on to what's next; the lesson's practice finishes it.
    if (phase.name === 'exercise') return beginExercise(phase.page, phase.index + 1);
    // A time through that skipped the intro's quiz (only offered for testing, see pageWays) just leaves, as in a reading lesson.
    if (skippedAsk) return onExit();
    onComplete(lesson.id);
    showDone();
  };

  // What S plays. While a letter is on screen waiting to be named, its name would give the answer away.
  const audio =
    phase.name === 'teach'
      ? lesson.items[phase.index].hebrewName
      : soundCheck
        ? lesson.items[soundCheck.index].hebrewName
        : question && (chosen || typed !== null || question.direction === 'letter')
        ? audioOf(question)
        : null;

  // The lesson review: straight to its screen, the way a learner would get there.
  useEffect(() => {
    if (!review) return;
    switch (review.name) {
      case 'intro':
      case 'ready':
      case 'page':
      case 'teach':
        return setPhase(review);
      case 'exercise':
        return beginExercise(review.page, review.index, review.direction);
      case 'check':
        // The other of two sounds, after typing the first.
        return beginCheck(review.index, { step: review.step, first: review.step === 'other' ? lesson.items[review.index].translit : undefined });
      case 'practice':
        return beginPractice(review.direction);
      case 'words':
        return beginPractice();
      case 'done':
        return setPhase({ name: 'done', at: 1 });
    }
  }, []);

  useEffect(() => () => void speaker.stop(), []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || isTypingTarget(e.target)) return;
      if (phase.name === 'words' || exercise?.kind === 'words' || exercise?.kind === 'sounds' || exercise?.kind === 'chart' || exercise?.kind === 'split' || exercise?.kind === 'open-closed' || exercise?.kind === 'doubled' || exercise?.kind === 'sheva') return; // these handle their own keys
      const go = e.key === 'Enter' || e.key === ' ';
      if (go && isChartButton(e.target)) return; // Play, or a letter: the button's own click
      if (e.key === 's' || e.key === 'S') {
        if (audio && speaker.canPlay(audio)) {
          e.preventDefault();
          speaker.speak(audio);
        }
      } else if (tfQuestion) {
        const value = e.key === '1' || e.key === 't' ? true : e.key === '2' || e.key === 'f' ? false : null;
        if (tfChosen === null && value !== null) {
          e.preventDefault();
          setTfChosen(value);
        } else if (tfChosen !== null && go) {
          e.preventDefault();
          proceedQuiz();
        }
      } else if (question?.direction === 'translit' || soundCheck) {
        // The answer box handles its own keys.
      } else if (question) {
        const n = Number(e.key);
        const choices = choicesOf(question);
        if (!chosen && n >= 1 && n <= choices.length) {
          e.preventDefault();
          choose(choices[n - 1]);
        } else if (chosen && go) {
          e.preventDefault(); // don't also "click" a focused button
          if (phase.name === 'check') proceedCheck();
          else proceed();
        }
      } else if (go && phase.name !== 'done') {
        if (isTabbedButton(e.target)) return; // Back, Start the quiz…: the button's own click
        if (e.target instanceof HTMLAnchorElement) return; // a link in the text: Enter opens it
        e.preventDefault();
        forward();
      }
    };
    /** A page with no question up: a button reached with Tab takes Enter and Space itself. */
    const onPage = !tfQuestion && !question && !soundCheck;
    const swallowSpaceUp = (e: KeyboardEvent) => {
      // The done screen leaves Space to whichever button has focus (see DoneActions).
      if (e.key !== ' ' || isTypingTarget(e.target) || isChartButton(e.target) || phase.name === 'done') return;
      if (onPage && isTabbedButton(e.target)) return;
      e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('keyup', swallowSpaceUp);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('keyup', swallowSpaceUp);
    };
  });

  /** What the lesson teaches one of a page: a letter, or a vowel mark. */
  const noun = lesson.kind === 'vowels' ? 'vowel' : 'letter';
  // Reading lessons: the intro is page 1, then one page per section of the file.
  const pageCount = lesson.pages.length + 1;
  /** Over a page: how far through the lesson it is, by its parts, and what this part is. */
  const progress = (name: string, count?: string) => (
    <LessonProgress at={pageOf(lesson, phase)} parts={lessonParts(lesson)} name={name} count={count} lesson={`Lesson ${lesson.number} · ${lesson.title}`} />
  );
  /** "page 2 of 3", for a reading lesson with more than one. */
  const pageOfAll = (page: number) => (lesson.kind === 'reading' && pageCount > 1 ? `page ${page} of ${pageCount}` : undefined);
  /** "letter 2 of 4" */
  const itemOfAll = (index: number) => `${noun} ${index + 1} of ${lesson.items.length}`;
  /** The label of the button that goes on from page `page` (0 is the first page) by `way`. */
  const wayLabel = (page: number, way: PageWay) => {
    const asks = lesson.exercises[page]?.[0];
    if (way === 'ask' && asks) return { quiz: 'Start the quiz', letters: 'Start practice', words: 'Start sight reading', sounds: 'Start practice', chart: 'Fill in the chart', split: 'Start practice', 'open-closed': 'Start practice', doubled: 'Start practice', sheva: 'Start practice' }[asks.kind];
    if (lesson.kind !== 'reading') return 'Start the lesson';
    return page < lesson.pages.length ? 'Next page' : 'Finish lesson';
  };
  /** The main button at the bottom of page `page`, the one Enter presses. */
  const pageButton = (page: number) => wayLabel(page, ways(page).main);
  /** Beside it, the other way on from page `page`, if there is one (see pageWays). */
  const otherPageButton = (page: number) => {
    const { main, other } = ways(page);
    if (!other) return null;
    // Going on is second only for testing (see pageWays), before the lesson is complete.
    const title = other === 'next' && main === 'ask' ? ui('lesson.skip-ask').text.trim() : undefined;
    return (
      <button type="button" className="secondary" title={title} onClick={() => goOn(page, other)}>
        {wayLabel(page, other)}
      </button>
    );
  };
  /** Over the bar of what a page asks: that page's title. */
  const exerciseTitle = (page: number) => (page === 0 ? (lesson.introHeading ?? lesson.title) : lesson.pages[page - 1].section);
  const startLabel =
    lesson.kind === 'reading' || lesson.exercises[0]?.[0]
      ? pageButton(0)
      : lesson.items.length > 0
        ? 'Start the lesson'
        : 'Start practice';

  if (phase.name === 'words' && lesson.rounds?.split) {
    const bank = lesson.rounds.split;
    return (
      <SyllableSplitSession
        key={phase.run}
        title={lesson.title}
        words={bank}
        start={() => splitRound(bank, lesson.rounds?.size ?? SPLIT_ROUND_SIZE)}
        onFinish={(reading) => {
          // Ranked against the rounds before it: `record` doesn't have this one yet.
          const rank = readingRank(record?.reading, reading);
          onRound(lesson.id, reading);
          showDone({ reading, rank });
        }}
      />
    );
  }

  if (phase.name === 'words' && lesson.rounds?.phrases) {
    const bank = lesson.rounds.phrases;
    return (
      <PhraseReadingSession
        key={phase.run}
        // The rounds done say which verses this one reads.
        start={() => startPhrasePractice(phraseRound(bank, record?.rounds ?? 0, lesson.rounds?.passage?.ramp))}
        words={lesson.words}
        known={lesson.known}
        lookAlikes={lookAlikes}
        onFinish={(reading) => {
          // Ranked against the rounds before it: `record` doesn't have this one yet.
          const rank = readingRank(record?.reading, reading);
          onRound(lesson.id, reading);
          showDone({ reading, rank });
        }}
        onExit={onExit}
      />
    );
  }

  if (phase.name === 'words') {
    const round = record?.rounds ?? 0;
    const onFinish = (round: WordPractice) => {
      // Ranked against the rounds before it: `record` doesn't have this one yet.
      const rank = readingRank(record?.reading, round.reading);
      onRound(lesson.id, round.reading);
      showDone({ reading: round.reading, rank });
    };
    // Read a syllable at a time, or whole with every mark (Full Sight Reading): each word is heard after it's answered.
    if (lesson.rounds?.bySyllable || lesson.rounds?.full) {
      const { size, order, frequencyRoot: root, full } = lesson.rounds;
      // Sight Reading Syllables always asks some words with a furtive Patah or an ending Yod, like Syllable Splitting.
      const plan = () => (full ? undefined : { required: pickSlides(lesson.words, splitWord), filler: [] });
      return (
        <SyllableReadingSession
          key={phase.run}
          title={lesson.title}
          start={() => startWordPractice(lesson.words, Math.random, size, plan(), { order, root })}
          words={lesson.words}
          known={lesson.known}
          lookAlikes={lookAlikes}
          full={full}
          onFinish={onFinish}
          onExit={onExit}
        />
      );
    }
    return (
      <WordPracticeSession
        key={phase.run}
        title={lesson.title}
        start={() =>
          lesson.rounds?.lettersOnly
            ? startLetterPractice(lesson.words)
            : startWordPractice(
                lesson.words,
                Math.random,
                lesson.rounds?.size ?? wordsInRound(round),
                roundPlan(lesson.words, round, { size: lesson.rounds?.size, order: lesson.rounds?.order, fresh: lesson.rounds?.fresh, early: lesson.rounds?.early }),
                { order: lesson.rounds?.order, root: lesson.rounds?.frequencyRoot },
              )
        }
        words={lesson.words}
        known={lesson.known}
        lookAlikes={lookAlikes}
        onFinish={onFinish}
        onExit={onExit}
      />
    );
  }

  if (phase.name === 'exercise' && exercise?.kind === 'words') {
    const { page, index } = phase;
    return (
      <WordPracticeSession
        key={`page-words-${phase.run}`}
        title={`${exerciseTitle(page)} · sight reading`}
        start={() => startPageWords(exercise.words)}
        words={exercise.words}
        known={exercise.known}
        lookAlikes={lookAlikes}
        header={<ExerciseSource source={exercise.source} />}
        onFinish={() => beginExercise(page, index + 1)}
        onExit={onExit}
      />
    );
  }

  if (phase.name === 'exercise' && exercise?.kind === 'sounds') {
    const { page, index } = phase;
    return (
      <SoundsSession
        key={`page-sounds-${phase.run}`}
        title={`${exerciseTitle(page)} · practice`}
        items={exercise.items}
        header={<ExerciseSource source={exercise.source} />}
        onFinish={() => beginExercise(page, index + 1)}
      />
    );
  }

  if (phase.name === 'exercise' && exercise?.kind === 'chart') {
    const { page, index } = phase;
    return (
      <VowelChartSort
        key={`page-chart-${phase.run}`}
        title={`${exerciseTitle(page)} · vowel chart`}
        marks={exercise.marks}
        source={exercise.source}
        onFinish={() => beginExercise(page, index + 1)}
      />
    );
  }

  if (phase.name === 'exercise' && exercise?.kind === 'split') {
    const { page, index } = phase;
    return (
      <SyllableSplitSession
        key={`page-split-${phase.run}`}
        title={`${exerciseTitle(page)} · practice`}
        words={exercise.words}
        header={<ExerciseSource source={exercise.source} />}
        onFinish={() => beginExercise(page, index + 1)}
      />
    );
  }

  if (phase.name === 'exercise' && exercise?.kind === 'open-closed') {
    const { page, index } = phase;
    return (
      <OpenClosedSession
        key={`page-open-closed-${phase.run}`}
        title={`${exerciseTitle(page)} · practice`}
        words={exercise.words}
        header={<ExerciseSource source={exercise.source} />}
        onFinish={() => beginExercise(page, index + 1)}
      />
    );
  }

  if (phase.name === 'exercise' && exercise?.kind === 'doubled') {
    const { page, index } = phase;
    return (
      <DoubledOrNotSession
        key={`page-doubled-${phase.run}`}
        title={`${exerciseTitle(page)} · practice`}
        questions={exercise.words}
        header={<ExerciseSource source={exercise.source} />}
        onFinish={() => beginExercise(page, index + 1)}
      />
    );
  }

  if (phase.name === 'exercise' && exercise?.kind === 'sheva') {
    const { page, index } = phase;
    return (
      <VocalOrSilentSession
        key={`page-sheva-${phase.run}`}
        title={`${exerciseTitle(page)} · practice`}
        questions={exercise.words}
        header={<ExerciseSource source={exercise.source} />}
        onFinish={() => beginExercise(page, index + 1)}
      />
    );
  }

  if (phase.name === 'intro') {
    return (
      <div className="lesson" data-testid="lesson-intro">
        {progress(lesson.introHeading ?? ui('lesson.part-intro').text.trim(), pageOfAll(1))}
        {/* The first page's "## heading", or the lesson's "# Title" when the file starts with text. */}
        <CopyHeading
          file={lesson.intro.file}
          section={lesson.introHeading ?? null}
          text={lesson.introHeading ?? lesson.title}
          problem={lesson.introHeading ? pageHeadingProblem : undefined}
        />
        {lesson.rounds && <PracticeProgress lesson={lesson} record={record} completed={completed} together={together} />}
        <Markdown copy={lesson.intro} className="prose" />
        {(lesson.rounds?.bySyllable || lesson.rounds?.full || lesson.rounds?.phrases) && <AutoPlayCard />}
        <LessonFooter>
          {lesson.kind === 'words' && completed && next && (
            <button type="button" className="secondary" onClick={() => onOpen(next.id)}>
              Next: {next.title}
            </button>
          )}
          {/* Not past an intro quiz still to be asked: its way past, for testing, is beside it (pageWays). */}
          {lesson.items.length > 0 && ways(0).main !== 'ask' && (
            <button type="button" className="secondary" onClick={() => beginPractice()}>
              Skip to practice
            </button>
          )}
          {otherPageButton(0)}
          <button type="button" className="primary" onClick={forward}>
            {startLabel} <kbd>Enter</kbd>
          </button>
        </LessonFooter>
      </div>
    );
  }

  if (phase.name === 'page') {
    const page = lesson.pages[phase.index];
    return (
      <div className="lesson" data-testid="lesson-page">
        {progress(page.section ?? lesson.title, pageOfAll(phase.index + 2))}
        <CopyHeading file={page.file} section={page.section} text={page.section ?? ''} problem={pageHeadingProblem} />
        <Markdown copy={page} className="prose" />
        <LessonFooter onBack={back}>
          {otherPageButton(phase.index + 1)}
          <button type="button" className="primary" onClick={forward}>
            {pageButton(phase.index + 1)} <kbd>Enter</kbd>
          </button>
        </LessonFooter>
      </div>
    );
  }

  if (phase.name === 'exercise' && quiz && tfQuestion && pageQuiz) {
    const pageTitle = exerciseTitle(phase.page);
    return (
      <QuestionRun label={`${pageTitle} · quiz`} progress={progressThrough(quiz.correct + quiz.missed, quiz.queue.length)}>
        <ExerciseSource source={pageQuiz.source} />
        {/* Keyed by how many were answered: a missed one that comes straight back is asked afresh. */}
        <TrueFalseQuestion key={quiz.correct + quiz.missed} question={tfQuestion} chosen={tfChosen} onChoose={setTfChosen} onContinue={proceedQuiz} />
      </QuestionRun>
    );
  }

  if (phase.name === 'check' && question) {
    const right = chosen === answerOf(question);
    const last = phase.index === lesson.items.length - 1;
    // Right, with another step to go for this letter or vowel mark (its other sound, or its length): just "Next".
    const moreSteps = nextCheckStep(lesson.items[phase.index], phase.step) !== null;
    return (
      <div className="lesson" data-testid="lesson-check">
        {progress(ui('lesson.part-check').text.trim(), itemOfAll(phase.index))}
        <QuestionCard
          key={`${question.direction}:${choicesOf(question).join()}`}
          question={question}
          chosen={chosen}
          onChoose={choose}
          lesson={lesson}
          lookAlikes={lookAlikes}
          onContinue={proceedCheck}
          continueLabel={right ? (moreSteps ? 'Next' : last ? `See all the ${noun}s` : `Next ${noun}`) : 'Look at it again'}
        />
      </div>
    );
  }

  if (soundCheck) {
    const item = lesson.items[soundCheck.index];
    return (
      <div className="lesson" data-testid="lesson-check">
        {progress(ui('lesson.part-check').text.trim(), itemOfAll(soundCheck.index))}
        <SoundCheckCard
          key={`${soundCheck.index}-${soundCheck.step}`}
          item={item}
          step={soundCheck.step}
          first={soundCheck.first}
          last={soundCheck.index === lesson.items.length - 1}
          answer={typed}
          lesson={lesson}
          lookAlikes={lookAlikes}
          onAnswer={answerTyped}
          onContinue={proceedSoundCheck}
          onExit={onExit}
        />
      </div>
    );
  }

  if (phase.name === 'teach') {
    const item = lesson.items[phase.index];
    // A completed lesson goes straight to the next letter, unless back here after a miss in its quick check.
    const skipCheck = completed && !phase.resume;
    const last = phase.index === lesson.items.length - 1;
    return (
      <div className="lesson" data-testid="lesson-teach">
        {progress(item.name, itemOfAll(phase.index))}
        <TeachCard key={item.id} item={item} autoPlay={autoPlay} />
        <LessonFooter onBack={back}>
          {skipCheck && (
            <button type="button" className="secondary" onClick={() => beginCheck(phase.index)}>
              Quick check
            </button>
          )}
          <button type="button" className="primary" onClick={forward}>
            {skipCheck ? (last ? `See all the ${noun}s` : `Next ${noun}`) : 'Review'} <kbd>Enter</kbd>
          </button>
        </LessonFooter>
        <p className="keys-hint">
          <kbd>Enter</kbd> {skipCheck ? (last ? `see all the ${noun}s` : `next ${noun}`) : 'review'} · <kbd>S</kbd> hear the name · <kbd>Esc</kbd> leave
        </p>
      </div>
    );
  }

  if (phase.name === 'ready') {
    return (
      <div className="lesson" data-testid="lesson-ready">
        {progress(ui('lesson.part-practice').text.trim())}
        <h2>Your {noun}s</h2>
        <Markdown copy={ui(lesson.kind === 'vowels' ? 'lesson.vowels-hint' : 'lesson.letters-hint')} className="muted" />
        <LetterChart items={lesson.items} glyph={lesson.kind === 'vowels' ? (item) => <ItemGlyph item={lesson.items.find((i) => i.id === item.id)!} /> : undefined} />
        <Markdown copy={ui(lesson.kind === 'vowels' ? 'lesson.vowels-practice-intro' : 'lesson.practice-intro')} className="prose" />
        <LessonFooter onBack={back}>
          <button type="button" className="primary" onClick={() => beginPractice()}>
            Start practice <kbd>Enter</kbd>
          </button>
        </LessonFooter>
      </div>
    );
  }

  if (phase.name === 'done' && lesson.kind === 'words') {
    return (
      <RoundDone
        lesson={lesson}
        next={next}
        record={record}
        reading={phase.reading}
        rank={phase.rank ?? null}
        completed={completed}
        streakUp={streakUp}
        streak={streak}
        together={together}
        onAgain={() => beginPractice()}
        onOpen={onOpen}
        onExit={onExit}
      />
    );
  }

  if (phase.name === 'done') {
    const reading = lesson.kind === 'reading';
    return (
      <div className="session-done" data-testid="lesson-done">
        <Confetti variant="fall" />
        <h2>Lesson complete</h2>
        <StreakUp state={streak} change={streakUp} />
        <Markdown copy={lesson.complete} className="prose lesson-complete-text" />
        <DoneActions
          next={next}
          again={reading ? 'Repeat lesson' : 'Practice again'}
          onAgain={reading ? () => setPhase({ name: 'intro' }) : () => beginPractice()}
          onOpen={onOpen}
          onExit={onExit}
        />
      </div>
    );
  }

  if (!practice || !question) return null;
  return (
    <QuestionRun
      label={`${phase.name === 'exercise' ? exerciseTitle(phase.page) : `Lesson ${lesson.number}`} · practice`}
      progress={progressThrough(practice.correct + practice.missed, practice.queue.length)}
    >
      {exercise?.kind === 'letters' && <ExerciseSource source={exercise.source} />}
      {question.syllable ? (
        <SyllableQuestionCard
          key={`${practice.correct + practice.missed}`}
          question={question}
          syllable={question.syllable}
          answer={typed}
          lesson={practiced}
          lookAlikes={lookAlikes}
          onAnswer={answerTyped}
          onContinue={proceed}
          onExit={onExit}
        />
      ) : question.direction === 'translit' ? (
        <TypedQuestionCard
          key={`${practice.correct + practice.missed}`}
          question={question}
          answer={typed}
          lesson={practiced}
          lookAlikes={lookAlikes}
          onAnswer={answerTyped}
          onContinue={proceed}
          onExit={onExit}
        />
      ) : (
        <QuestionCard
          key={`${practice.correct + practice.missed}`}
          question={question}
          chosen={chosen}
          onChoose={choose}
          lesson={practiced}
          lookAlikes={lookAlikes}
          onContinue={proceed}
        />
      )}
    </QuestionRun>
  );
}

/** In edit mode, above what a page asks: the whole section it comes from, to edit. */
function ExerciseSource({ source }: { source: Copy }) {
  if (!import.meta.env.DEV) return null;
  return (
    <EditOnly>
      <p className="copy-editor-label">
        This page's {source.section?.split(':')[0].toLowerCase()}, all of it (src/content/{source.file} › ## {source.section})
      </p>
      <Markdown copy={source} />
    </EditOnly>
  );
}

/**
 * A button in a letter chart (Play, or a letter), the alphabet family tree (an
 * alphabet, or a letter), a switch in a demo (Shin and Sin, Dagesh) or one in the sheet
 * after an answer (Play, beside a letter), reached with the keyboard:
 * Enter and Space press it rather than move the lesson on. After a mouse click
 * the button keeps focus but isn't :focus-visible, so Enter still does what the
 * lesson's hint says.
 */
const isChartButton = (target: EventTarget | null) =>
  target instanceof Element &&
  target.closest('.letter-chart button, .family button, .letter-trees button, .shin-sin button, .dagesh-alphabet button, .sheet button') !== null &&
  target.matches(':focus-visible');

/**
 * A lesson's letters as a list, left to right in alphabetical order. Each letter
 * is set on its own; the list itself is not Hebrew text, so it isn't right to left.
 */
export function LetterList({ items, className }: { items: LessonItem[]; className: string }) {
  return (
    <span className={className}>
      {items.map((i) => (
        <ItemGlyph key={i.id} item={i} />
      ))}
    </span>
  );
}

speaker.addSounds(vowelSoundFiles());

/** A vowel mark's sound in Modern Hebrew, as the speaker plays it, or null for one that has none (a letter). */
const modernSound = (item: LessonItem): string | null => (item.carrier && VOWEL_SOUNDS.modern[item.name] ? soundKey('modern', item.name) : null);

/**
 * What a question's audio plays, once it's been answered. A quality question
 * asks how a vowel mark sounds, so it plays the sound (Modern: its *e* is the
 * same *e* in either pronunciation, and it's the voice the words are in). A
 * length question plays nothing: Modern Hebrew doesn't hold a long vowel any
 * longer, so its sound would say there's no difference. Every other question
 * plays the item's name.
 */
function audioOf(question: Question): string | null {
  if (question.direction === 'length') return null;
  if (question.direction === 'quality') return modernSound(question.item) ?? question.item.hebrewName;
  return question.item.hebrewName;
}

interface QuestionCardProps {
  question: Question;
  /** The answer picked; null while asking. */
  chosen: string | null;
  onChoose: (id: string) => void;
  lesson: Lesson;
  onContinue: () => void;
  /** What the button says once answered; "Continue" if not given. */
  continueLabel?: string;
}

export function QuestionCard({ lookAlikes, ...props }: QuestionCardProps & { lookAlikes: string[][] }) {
  const { question, chosen, onChoose, onContinue, continueLabel } = props;
  const { item, direction, options } = question;
  if (direction === 'length' || direction === 'quality') return <GroupQuestionCard {...props} />;
  const vowel = !!item.carrier;
  const byName = direction === 'letter';
  return (
    <QuestionBody
      prompt={<Markdown copy={ui(byName ? (vowel ? 'quiz.vowel-prompt' : 'quiz.letter-prompt') : vowel ? 'quiz.vowel-name-prompt' : 'quiz.name-prompt')} className="question-prompt" />}
      data-answer={item.id}
      data-direction={direction}
    >
      <div className="card-front">
        {byName ? <span className="quiz-name">{item.name}</span> : <ItemGlyph item={item} className="quiz-glyph" plain />}
        {(byName || chosen) && <PlayButton text={item.hebrewName} />}
      </div>
      <div className={`options ${byName ? 'options-letters' : ''}`}>
        {options.map((o, i) => (
          <AnswerOption key={o.id} state={optionState(o.id, item.id, chosen)} n={i + 1} data-item={o.id} onClick={() => onChoose(o.id)}>
            {byName ? <ItemGlyph item={o} plain /> : o.name}
          </AnswerOption>
        ))}
      </div>
      {chosen && (
        <FeedbackSheet {...letterFeedback(question, chosen, lookAlikes)} onContinue={onContinue} continueLabel={continueLabel} />
      )}
    </QuestionBody>
  );
}

/**
 * A vowel mark's length or quality: the mark is shown (not its name), and you
 * pick long, short or extra-short, or one of the lesson's qualities (`i` or
 * `e`). A miss lists each of the lesson's vowel marks with its length or
 * quality, so the difference is right there.
 */
function GroupQuestionCard({ question, chosen, onChoose, lesson, onContinue, continueLabel }: QuestionCardProps) {
  const { item } = question;
  const quality = question.direction === 'quality';
  const answer = answerOf(question);
  const right = chosen === answer;
  /** An option's label: Long, or an italic *e*. */
  const label = (choice: string) => (quality ? <QualityLabel quality={choice as VowelQuality} /> : lengthLabel(choice as VowelLength));
  /** What a vowel mark is, in a sentence: "extra-short", or "*e*". */
  const groupOf = (i: LessonItem) => (quality ? `*${i.quality}*` : lengthLabel(i.length!).toLowerCase());
  const answerText = quality
    ? ui('quiz.quality-answer').text.trim().replaceAll('{name}', item.name).replaceAll('{quality}', item.quality!)
    : ui('quiz.length-answer').text.trim().replaceAll('{name}', item.name).replaceAll('{length}', groupOf(item));
  const audio = audioOf(question);
  return (
    <QuestionBody prompt={<Markdown copy={ui(quality ? 'quiz.quality-prompt' : 'quiz.length-prompt')} className="question-prompt" />} data-answer={answer} data-direction={question.direction}>
      <div className="card-front">
        <ItemGlyph item={item} className="quiz-glyph" plain />
        {chosen && audio && <PlayButton text={audio} />}
      </div>
      <div className="options">
        {choicesOf(question).map((choice, i) => (
          <AnswerOption key={choice} state={optionState(choice, answer, chosen)} n={i + 1} data-item={choice} onClick={() => onChoose(choice)}>
            {label(choice)}
          </AnswerOption>
        ))}
      </div>
      {chosen && (
        <FeedbackSheet result={right ? 'right' : 'missed'} head={feedbackHead(right, false)} onContinue={onContinue} continueLabel={continueLabel}>
          <RichText text={answerText} />
          {!right && (
            <LetterRows label={ui('lesson.vowels-list').text.trim()} testId="vowel-rows">
              {lesson.items
                .filter((i) => (quality ? i.quality : i.length))
                .map((i) => (
                  // A quality's vowel marks play their sounds, so one *i* and one *e* can be heard side by side.
                  <LetterRow
                    key={i.id}
                    id={i.id}
                    glyph={<ItemGlyph item={i} plain />}
                    name={i.name}
                    sound={quality ? <QualityLabel quality={i.quality!} /> : groupOf(i)}
                    audio={quality ? modernSound(i) : null}
                    audioLabel={`Hear ${i.name}`}
                  />
                ))}
            </LetterRows>
          )}
        </FeedbackSheet>
      )}
    </QuestionBody>
  );
}

/** Which letter or vowel mark it is. A look-alike picked is a near miss, as it is when typed, with the pair's hint if it has one. */
function letterFeedback(question: Question, chosen: string, lookAlikes: string[][]): SheetFeedback {
  const { item } = question;
  const right = chosen === item.id;
  const picked = question.options.find((o) => o.id === chosen)!;
  const near = !right && areLookAlikes(item.id, picked.id, lookAlikes);
  const hint = near ? findCopy('look-alikes.md', lookAlikeKey(item.id, picked.id)) : undefined;
  return {
    result: right ? 'right' : 'missed',
    head: feedbackHead(right, near),
    children: right ? (
      <p>
        <ItemGlyph item={item} className="inline-he" plain /> is {item.name}: {item.sound}.
      </p>
    ) : (
      <>
        <CompareTiles right={<TileFigure glyph={<ItemGlyph item={item} plain />} name={item.name} />} yours={<TileFigure glyph={<ItemGlyph item={picked} plain />} name={picked.name} />} />
        {hint && <Markdown copy={hint} className="look-alike-hint" />}
        <Markdown copy={item.tip} className="note" />
      </>
    ),
  };
}

/** A page's true/false question, and why it's the one or the other. */
export function TrueFalseQuestion({ question, chosen, onChoose, onContinue }: { question: TrueFalse; chosen: boolean | null; onChoose: (value: boolean) => void; onContinue: () => void }) {
  const right = chosen === question.answer;
  return (
    <QuestionBody prompt={<Markdown copy={ui('quiz.true-false-prompt')} className="question-prompt" />} data-answer={String(question.answer)}>
      <RichText text={question.statement} className="tf-statement" />
      <div className="options">
        {[true, false].map((value, i) => (
          <AnswerOption key={String(value)} state={optionState(value, question.answer, chosen)} n={i + 1} onClick={() => onChoose(value)}>
            {value ? 'True' : 'False'}
          </AnswerOption>
        ))}
      </div>
      {chosen !== null && (
        <FeedbackSheet result={right ? 'right' : 'missed'} head={feedbackHead(right, false)} onContinue={onContinue}>
          {/* A right answer needs no telling which it was: "Correct" then "It's false" reads as a contradiction. */}
          {!right && <p>It's {question.answer ? 'true' : 'false'}.</p>}
          {question.explanation && <RichText text={question.explanation} />}
        </FeedbackSheet>
      )}
    </QuestionBody>
  );
}

/** Every letter taught so far, as Sight Reading reads them: for spotting look-alike mix-ups. */
const knownLetters = (lesson: Pick<Lesson, 'known'>) =>
  lesson.known.map((k): WordLetter => ({ letter: k.id, name: k.name, translit: k.translit, also: k.also }));

/** A note for an answer that misread the task, shown under the box with another try. */
const noteFor = (key: UiKey | null) => key && <Markdown copy={ui(key)} />;

/** Which note a typed letter's answer gets instead of being checked: both transliterations at once, a name, or vowels; or null to check it. */
export function letterSlip(item: LessonItem, text: string, lesson: Pick<Lesson, 'known'>): UiKey | null {
  const word = letterWord(item);
  if (isRight(word, text)) return null;
  if (typedBoth(text, item)) return 'quiz.letter-both';
  if (typedName(text, lesson.known)) return 'quiz.letter-name';
  // A vowel letter (וֹ) is written with a vowel, so there's no "no vowels" note for it.
  if (!isVowelLetter(word.letters[0]) && hasVowels(text, knownLetters(lesson))) return 'quiz.letter-vowels';
  return null;
}

/** The same for a typed syllable (syllableSlip). */
export function syllableNote(s: Syllable, text: string, lesson: Pick<Lesson, 'known'>): UiKey | null {
  const slip = syllableSlip(s, text, lesson.known);
  return slip && ({ 'no-vowel': 'quiz.syllable-no-vowel', 'silent-sheva': 'quiz.syllable-silent-sheva', 'no-letter': 'quiz.syllable-no-letter', name: 'quiz.syllable-name' } as const)[slip];
}

/** The same for a quick check's typed step, which at 'other' also has the one they already typed. */
export function soundSlip(item: LessonItem, step: 'one' | 'other', first: string | undefined, text: string, lesson: Pick<Lesson, 'known'>): UiKey | null {
  if (step === 'other' && isSameAsFirst(text, first)) return 'quiz.sound-same';
  if (readingsLeft(item, step, first).includes(normalizeAnswer(text))) return null;
  // Both at once has the right one in it, but they still type it on its own.
  if (typedBoth(text, item)) return step === 'other' ? 'quiz.letter-both-other' : 'quiz.letter-both';
  if (typedName(text, lesson.known)) return 'quiz.letter-name';
  if (hasVowels(text, knownLetters(lesson))) return 'quiz.letter-vowels';
  return null;
}

/**
 * A transliteration question: the letter is shown, and you type how it's
 * transliterated, in the same box as Sight Reading. Either transliteration of
 * a letter with two is right (b or v for ב). Typing a letter's name, vowels
 * or both of its transliterations at once is misreading the task, not the
 * letter: a note, and they try again. Something too long to be a letter's
 * can't be checked at all (TranslitAnswer's `tooLong`), and "I don't know"
 * shows the answer.
 */
export function TypedQuestionCard({
  question,
  answer,
  lesson,
  lookAlikes,
  onAnswer,
  onContinue,
  onExit,
}: {
  question: Question;
  answer: string | null;
  lesson: Lesson;
  lookAlikes: string[][];
  onAnswer: (answer: string) => void;
  onContinue: () => void;
  onExit: () => void;
}) {
  const { item } = question;
  const word = useMemo(() => letterWord(item), [item]);
  const known = useMemo(() => knownLetters(lesson), [lesson]);
  // Buttons for ' and ẖ, once a letter written with one has been taught.
  const specials = useMemo(() => specialCharacters(lesson.known.map(letterWord)), [lesson.known]);
  const answered = answer !== null;
  // "I don't know" answers with nothing: the answer is shown, with nothing to compare it to.
  const gaveUp = answered && !answer.trim();
  const right = answered && isRight(word, answer);
  const mixUp = answered && !right && !gaveUp ? findMixUp(word, answer, known, lookAlikes) : null;
  const shapes = answered && !right && !mixUp && !gaveUp ? findShapeReadings(word, answer) : null;

  const sendBack = (text: string) => noteFor(letterSlip(item, text, lesson));

  return (
    <QuestionBody prompt={<Markdown copy={ui('quiz.translit-prompt')} className="question-prompt" />} data-answer={item.id} data-direction="translit" data-translit={item.translit}>
      <div className="card-front">
        <He className="quiz-glyph">{item.id}</He>
        {answered && <PlayButton text={item.hebrewName} />}
      </div>
      <TranslitAnswer
        saysTyped
        answer={answer}
        right={right}
        specials={specials}
        het={hasHet(item.translit)}
        sendBack={sendBack}
        tooLong={(text) => tooLongForLetter(text, lesson.known)}
        onAnswer={onAnswer}
        onGiveUp={() => onAnswer('')}
        onContinue={onContinue}
        onExit={onExit}
        feedback={
          answer === null
            ? undefined
            : {
                result: right ? 'right' : gaveUp ? 'shown' : 'missed',
                head: gaveUp ? "Here's the answer" : feedbackHead(right, !!mixUp || !!shapes),
                children: (
                  <>
                    {shapes && <YodNote />}
                    {mixUp && <LookAlikeNote mixUp={mixUp} />}
                    <p>
                      <He className="inline-he">{item.id}</He> is {item.name}, written <Translits readings={readingsOf(item)} />: {item.sound}.
                      {!right && !gaveUp && (
                        <span className="muted">
                          {' '}
                          (you typed <span className="word-translit">{answer.trim()}</span>)
                        </span>
                      )}
                    </p>
                    {!right && <Markdown copy={item.tip} className="note" />}
                  </>
                ),
              }
        }
      />
    </QuestionBody>
  );
}

/**
 * A vowels lesson's typed question: a vowel mark on a letter (בָּ), to read as
 * a syllable, letter and vowel together (`ba`). Just the letter, just the
 * vowel, or a name is misreading the task: a note, and they try again. A miss
 * shows how it reads, letter by vowel; with the letter right and the vowel not,
 * or the vowel right and the letter read as a look-alike, it's "Close!".
 */
export function SyllableQuestionCard({
  question,
  syllable: s,
  answer,
  lesson,
  lookAlikes,
  onAnswer,
  onContinue,
  onExit,
}: {
  question: Question;
  syllable: Syllable;
  answer: string | null;
  lesson: Lesson;
  lookAlikes: string[][];
  onAnswer: (answer: string) => void;
  onContinue: () => void;
  onExit: () => void;
}) {
  const { item } = question;
  /** Every letter a syllable in the lesson is on, for look-alikes and the ' and ẖ buttons. */
  const letters = useMemo(() => {
    const byId = new Map(Object.values(lesson.syllables).flat().map((x) => [x.letterForm, syllableLetter(x)]));
    return [...byId.values()];
  }, [lesson.syllables]);
  const specials = useMemo(() => specialCharacters(letters.map((l) => ({ word: l.letter, count: 0, letters: [l], translit: l.translit }))), [letters]);
  const answered = answer !== null;
  const gaveUp = answered && !answer.trim();
  const right = answered && isSyllableRight(s, answer);
  const miss = answered && !right && !gaveUp ? syllableMiss(s, answer, letters, lookAlikes) : null;
  const vowelOff = miss && miss.letterRight && !miss.vowelRight;
  const vowelTranslit = s.translit.slice(s.consonant.length);

  const sendBack = (text: string) => noteFor(syllableNote(s, text, lesson));

  return (
    <QuestionBody prompt={<Markdown copy={ui('quiz.syllable-prompt')} className="question-prompt" />} data-answer={s.form} data-direction="translit" data-translit={s.translit}>
      <div className="card-front">
        <He className="quiz-glyph">{s.form}</He>
      </div>
      <TranslitAnswer
        saysTyped
        answer={answer}
        right={right}
        specials={specials}
        het={hasHet(s.translit)}
        sendBack={sendBack}
        // A name (`kamats`) is long too, but it gets its own note on Check, so it isn't held back here.
        tooLong={(text) => normalizeAnswer(text).length > Math.max(...syllableReadings(s).map((r) => r.length)) + 2 && syllableSlip(s, text, lesson.known) !== 'name'}
        longNote="quiz.syllable-long"
        onAnswer={onAnswer}
        onGiveUp={() => onAnswer('')}
        onContinue={onContinue}
        onExit={onExit}
        feedback={
          answer === null
            ? undefined
            : {
                result: right ? 'right' : gaveUp ? 'shown' : 'missed',
                head: gaveUp ? "Here's the answer" : feedbackHead(right, !!miss && isNearSyllable(miss)),
                children: (
                  <>
                    {miss?.mixUp && <LookAlikeNote mixUp={miss.mixUp} />}
                    {vowelOff && <RichText text={ui('quiz.syllable-vowel-off').text.replaceAll('{vowel}', item.name).replaceAll('{translit}', vowelTranslit)} />}
                    <p>
                      <He className="inline-he">{s.form}</He> reads <Translits readings={syllableReadings(s).slice(0, 1)} />: <He className="inline-he">{s.letterForm}</He> {s.card.name}{' '}
                      {s.consonant ? <Translit text={s.consonant} /> : <span className="muted">{ui('quiz.syllable-silent').text.trim()}</span>}, then {item.name} <Translit text={vowelTranslit} />.
                      {!right && !gaveUp && (
                        <span className="muted">
                          {' '}
                          (you typed <span className="word-translit">{answer.trim()}</span>)
                        </span>
                      )}
                    </p>
                    {!right && (!miss || !miss.vowelRight) && <Markdown copy={item.tip} className="note" />}
                    {!right && miss && !miss.letterRight && !miss.mixUp && s.card.note && <Markdown copy={s.card.note} className="note" />}
                  </>
                ),
              }
        }
      />
    </QuestionBody>
  );
}

/**
 * A quick check's typed step, for a letter with two transliterations (ב b or
 * v): at 'one', type either; at 'other', the one not typed yet. Typing the
 * letter's name, vowels, both at once, or at 'other' the one already typed,
 * is misreading the question: a note, and they try again. Something too long
 * to be a letter's can't be checked at all, and "I don't know" shows the answer.
 */
export function SoundCheckCard({
  item,
  step,
  first,
  last,
  answer,
  lesson,
  lookAlikes,
  onAnswer,
  onContinue,
  onExit,
}: {
  item: LessonItem;
  step: 'one' | 'other';
  /** At 'other': what was typed at 'one'. */
  first?: string;
  /** The lesson's last letter: after it comes the summary. */
  last: boolean;
  answer: string | null;
  lesson: Lesson;
  lookAlikes: string[][];
  onAnswer: (answer: string) => void;
  onContinue: () => void;
  onExit: () => void;
}) {
  const word = useMemo(() => letterWord(item), [item]);
  const known = useMemo(() => knownLetters(lesson), [lesson]);
  const specials = useMemo(() => specialCharacters(lesson.known.map(letterWord)), [lesson.known]);
  const left = readingsLeft(item, step, first);
  const answered = answer !== null;
  const gaveUp = answered && !answer.trim();
  const right = answered && left.includes(normalizeAnswer(answer));
  const mixUp = answered && !right && !gaveUp ? findMixUp(word, answer, known, lookAlikes) : null;

  const sendBack = (text: string) => noteFor(soundSlip(item, step, first, text, lesson));

  const continueLabel = !right ? 'Look at it again' : step === 'one' ? 'Next' : last ? 'See all the letters' : 'Next letter';
  return (
    <QuestionBody prompt={<Markdown copy={ui(step === 'one' ? 'quiz.sound-one-prompt' : 'quiz.sound-other-prompt')} className="question-prompt" />} data-answer={item.id} data-direction="sounds" data-step={step}>
      <div className="card-front">
        <He className="quiz-glyph">{item.id}</He>
        <PlayButton text={item.hebrewName} label={`Say ${item.name}`} />
      </div>
      {step === 'other' && first !== undefined && (
        <p className="muted sound-first" data-testid="sound-first">
          {item.name} has two transliterations. One is <Translit text={first} />.
        </p>
      )}
      <TranslitAnswer
        saysTyped
        answer={answer}
        right={right}
        specials={specials}
        het={hasHet(item.translit)}
        sendBack={sendBack}
        tooLong={(text) => tooLongForLetter(text, lesson.known)}
        onAnswer={onAnswer}
        onGiveUp={() => onAnswer('')}
        onContinue={onContinue}
        continueLabel={continueLabel}
        onExit={onExit}
        feedback={
          answer === null
            ? undefined
            : {
                result: right ? 'right' : gaveUp ? 'shown' : 'missed',
                head: gaveUp ? "Here's the answer" : feedbackHead(right, !!mixUp),
                children: (
                  <>
                    {mixUp && <LookAlikeNote mixUp={mixUp} />}
                    {right && step === 'one' ? (
                      <p>
                        <Translit text={normalizeAnswer(answer)} /> is one of them. Now for the other one!
                      </p>
                    ) : (
                      <p>
                        <He className="inline-he">{item.id}</He> is {item.name}, written <Translits readings={readingsOf(item)} />: {item.sound}.
                        {!right && !gaveUp && (
                          <span className="muted">
                            {' '}
                            (you typed <span className="word-translit">{answer.trim()}</span>)
                          </span>
                        )}
                      </p>
                    )}
                  </>
                ),
              }
        }
      />
    </QuestionBody>
  );
}

/** A finished round's card: the practice's target, how fast the round went, and under that how much has been read. The Bible reader's rounds end with it too. */
export function RoundCard({
  lesson,
  record,
  reading,
  rank,
  stage,
  completed,
  verses,
  together,
}: {
  lesson: Lesson;
  /** The practice's record, this round included. */
  record?: PracticeRecord;
  /** The round's reading, for how fast it went. */
  reading?: Reading;
  /** Where its speed ranks among earlier rounds: 1 for the fastest yet, up to 3; null otherwise. */
  rank: number | null;
  /** How far the target is filled (targetStage). */
  stage: number;
  completed: boolean;
  /** For verses, how many have been read, in place of the rounds done. */
  verses?: number;
  together?: ReadTogether;
}) {
  const rate = reading ? perMinute(reading) : null;
  /** What the round's speed counts: letters read, or syllables split. */
  const unit = lesson.rounds?.split ? 'syllable' : 'letter';
  const amount = reading?.syllables ?? reading?.letters ?? 0;
  /** The fastest round's letters (or syllables) a minute, when an earlier round was faster than this one. */
  const best = record?.reading?.best[0];
  const faster = best !== undefined && rate !== null && rank !== 1 && Math.round(best) > rate ? Math.round(best) : null;
  const text = (key: UiKey) => ui(key).text.trim();
  return (
    // Laid out like the streak's card: the practice's target where the lamp is, filled as far as the rounds done.
    <div className="round-card" data-testid="reading-stat">
      <span className="practice-medal">
        <PracticeTarget stage={stage} />
      </span>
      {reading && rate !== null && (
        <div className="round-card-body">
          {rank !== null && (
            <p className="round-best" data-testid="reading-best">
              {rank === 1 ? text('round.best') : text('round.best-nth').replaceAll('{n}', ordinal(rank))}
            </p>
          )}
          <p className="round-rate" data-testid="reading-rate">
            <span className="round-rate-count">{rate.toLocaleString('en')}</span> {text(unit === 'syllable' ? (rate === 1 ? 'round.rate-syllable' : 'round.rate-syllables') : rate === 1 ? 'round.rate-one' : 'round.rate')}
          </p>
          <p className="round-read">
            {text('round.read').replaceAll('{amount}', plural(amount, unit)).replaceAll('{time}', duration(reading.ms))}
          </p>
          {faster !== null && (
            <RichText text={text('round.best-rate').replaceAll('{rate}', plural(faster, unit))} className="round-read" />
          )}
        </div>
      )}
      {/* Rounds done and how much has been read, as the practice's intro shows them. */}
      <PracticeStats lesson={lesson} record={record} completed={completed} best={false} verses={verses} together={together} />
    </div>
  );
}

/**
 * The end of a words lesson's round. No score: how fast the round went and how
 * much has been read, on a card beside the practice's target, under the streak's.
 * The round it takes to complete (`lesson.rounds`) completes the lesson; after that, every round is extra.
 */
function RoundDone({
  lesson,
  next,
  record,
  reading,
  rank,
  completed,
  streakUp,
  streak,
  together,
  onAgain,
  onOpen,
  onExit,
}: {
  lesson: Lesson;
  next?: Lesson;
  /** The practice's record, this round included: the rounds done and all the reading in them. */
  record?: PracticeRecord;
  /** The round's reading, for how fast it went. */
  reading?: Reading;
  /** Where its speed ranks among earlier rounds: 1 for the fastest yet, up to 3; null otherwise. */
  rank: number | null;
  /** Completed now or before (a lesson finished when it took fewer rounds counts). */
  completed: boolean;
  /** How this round changed the streak, if it did. */
  streakUp: StreakChange | null;
  streak: StreakState;
  /** A reading practice: what all the reading practices have read between them, this round included. */
  together?: ReadTogether;
  onAgain: () => void;
  onOpen: (lessonId: string) => void;
  onExit: () => void;
}) {
  const rounds = record?.rounds ?? 0;
  const toComplete = lesson.rounds!.toComplete;
  const left = completed ? 0 : toComplete - rounds;
  const justCompleted = rounds === toComplete;
  const text = (key: UiKey) => ui(key).text.trim();
  // A phrase practice: what its rounds have read of the passage, and the verses this round read (the round before the one that's next).
  const bank = lesson.rounds?.phrases;
  const passage = lesson.rounds?.passage;
  const verses = bank && passage ? { ...versesRead(bank, rounds, passage.ramp), round: rounds > 0 ? phraseRound(bank, rounds - 1, passage.ramp) : [] } : null;
  return (
    <div className="session-done round-done" data-testid="lesson-done" data-rounds={rounds}>
      {left <= 0 && <Confetti variant="fall" />}
      {/* "Practice: Sight Reading Words" → Sight Reading Words, over the heading */}
      <p className="round-lesson">{lesson.title.replace(/^Practice:\s*/, '')}</p>
      <h2>{text(justCompleted ? 'round.title-complete' : 'round.title')}</h2>
      {/* The last reading practice opens the Bible reader. */}
      {justCompleted && lesson.id === READER_REQUIRES && <Markdown copy={ui('reader.unlocked')} className="prose lesson-complete-text" />}
      <StreakUp state={streak} change={streakUp} />
      <RoundCard
        lesson={lesson}
        record={record}
        reading={reading}
        rank={rank}
        stage={targetStage(rounds, toComplete, left <= 0)}
        completed={left <= 0}
        verses={verses ? (together?.verses ?? verses.times) : undefined}
        together={together}
      />
      {verses && passage && <VersesRead passage={passage} verses={verses.round} read={verses.verses.length} next={verses.next ? phraseRound(bank!, rounds, passage.ramp) : []} />}
      {/* How much of the passage is read says how far along a phrase practice is, so it has no count of rounds left. */}
      {verses && left > 0 ? null : left === 1 ? (
        <Markdown copy={ui('practice.round-one-done')} className="prose lesson-complete-text" />
      ) : left > 1 ? (
        <p className="lesson-complete-text">{left} more rounds to complete the lesson.</p>
      ) : (
        <Markdown copy={lesson.complete} className="prose lesson-complete-text" />
      )}
      <DoneActions
        next={left <= 0 ? next : undefined}
        again={left > 0 ? 'Next round' : 'Practice again'}
        onAgain={onAgain}
        onOpen={onOpen}
        onExit={onExit}
        hint={false}
      />
    </div>
  );
}

const plural = (n: number, word: string) => `${n.toLocaleString('en')} ${word}${n === 1 ? '' : 's'}`;

/** 2nd, 3rd (ranks go up to BEST_KEPT). */
const ordinal = (n: number) => `${n}${({ 1: 'st', 2: 'nd', 3: 'rd' } as Record<number, string>)[n] ?? 'th'}`;

/** 45 seconds, 1 minute, 2 minutes 10 seconds. */
function duration(ms: number): string {
  const total = Math.max(1, Math.round(ms / 1000));
  const [minutes, seconds] = [Math.floor(total / 60), total % 60];
  if (minutes === 0) return plural(seconds, 'second');
  return seconds === 0 ? plural(minutes, 'minute') : `${plural(minutes, 'minute')} ${plural(seconds, 'second')}`;
}

/**
 * The buttons at the end of a lesson or round, with keys: Enter takes the first
 * (the next lesson if there is one, otherwise going again), R goes again, and
 * Esc goes home (App handles Esc). Tab moves between the buttons as usual, and
 * Enter or Space on a focused button presses that button.
 */
function DoneActions({
  next,
  again,
  onAgain,
  onOpen,
  onExit,
  hint = true,
}: {
  /** The lesson to offer next; none, and going again is the main button. */
  next?: Lesson;
  again: string;
  onAgain: () => void;
  onOpen: (lessonId: string) => void;
  onExit: () => void;
  /** Whether to list the keys again under the buttons. The end of a round doesn't: each button already shows its key. */
  hint?: boolean;
}) {
  const primary = next ? () => onOpen(next.id) : onAgain;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // A held-down Enter from the last answer shouldn't skip past this screen.
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey || isTypingTarget(e.target)) return;
      if (e.key === 'Enter' && !(e.target instanceof HTMLButtonElement)) {
        e.preventDefault();
        primary();
      } else if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        onAgain();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });
  return (
    <>
      <div className="row">
        {next && (
          <button type="button" className="primary" onClick={primary}>
            Next: {next.title} <kbd>Enter</kbd>
          </button>
        )}
        <button type="button" className={next ? 'secondary' : 'primary'} onClick={onAgain}>
          {again} <kbd>{next ? 'R' : 'Enter'}</kbd>
        </button>
        <button type="button" className="secondary" onClick={() => onExit()}>
          Home <kbd>Esc</kbd>
        </button>
      </div>
      {hint && (
        <p className="keys-hint">
          <kbd>Enter</kbd> {next ? 'next lesson' : again.toLowerCase()}
          {next && (
            <>
              {' '}
              · <kbd>R</kbd> {again.toLowerCase()}
            </>
          )}{' '}
          · <kbd>Esc</kbd> home
        </p>
      )}
    </>
  );
}

/**
 * A reading page's sounds practice: "What two sounds does this letter make?"
 * for each of its letters, picking both from a few, then Check. A miss shows
 * the letter's two sounds and whose a wrong pick is, and comes back a few
 * questions later without a word about it.
 */
function SoundsSession({ title, items, header, onFinish }: { title: string; items: TaughtLetter[]; header: ReactNode; onFinish: () => void }) {
  const [practice, setPractice] = useState(() => startSoundsPractice(items));
  const [picked, setPicked] = useState<string[]>([]);
  const [checked, setChecked] = useState(false);
  const question = practice.queue[0];
  const wanted = soundsOf(question.item).length;

  const toggle = (sound: string) => {
    if (checked) return;
    setPicked((now) => (now.includes(sound) ? now.filter((s) => s !== sound) : now.length < wanted ? [...now, sound] : now));
  };
  const check = () => {
    if (picked.length === wanted) setChecked(true);
  };
  const proceed = () => {
    if (!checked) return;
    const after = advanceSounds(practice, markSounds(question.item, picked) === 'right', items);
    if (after.queue.length === 0) return onFinish();
    setPractice(after);
    setPicked([]);
    setChecked(false);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || isTypingTarget(e.target)) return;
      const n = Number(e.key);
      if (!checked && n >= 1 && n <= question.options.length) {
        e.preventDefault();
        toggle(question.options[n - 1]);
      } else if (e.key === 'Enter' || e.key === ' ') {
        if (ownKey(e, '.option')) return;
        e.preventDefault();
        if (checked) proceed();
        else check();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const answered = practice.correct + practice.missed;
  const { item, options } = question;
  const own = soundsOf(item);
  const mark = checked ? markSounds(item, picked) : null;
  /** Marked, both of the letter's sounds are right, and a pick that isn't one is the learner's own. */
  const stateOf = (sound: string, on: boolean): OptionState => (!checked ? (on ? 'picked' : '') : own.includes(sound) ? 'right' : on ? 'yours' : 'dim');
  return (
    <QuestionRun label={title} progress={progressThrough(answered, practice.queue.length)}>
      {header}
      <QuestionBody key={answered} prompt={<Markdown copy={ui('quiz.sounds-prompt')} className="question-prompt" />} data-answer={own.join(' ')}>
        <div className="card-front">
          <He className="quiz-glyph">{item.id}</He>
          {checked && <PlayButton text={item.hebrewName} />}
        </div>
        <div className="options" role="group" aria-label="Sounds">
          {options.map((sound, i) => {
            const on = picked.includes(sound);
            return (
              <AnswerOption
                key={sound}
                state={stateOf(sound, on)}
                n={i + 1}
                data-sound={sound}
                aria-pressed={on}
                disabled={checked || (!on && picked.length === wanted)}
                onClick={() => toggle(sound)}
              >
                <Translit text={sound} />
              </AnswerOption>
            );
          })}
        </div>
        {!checked && (
          <button type="button" className="primary wide" disabled={picked.length < wanted} onClick={check}>
            Check <kbd>Enter</kbd>
          </button>
        )}
        {mark && <FeedbackSheet {...soundsFeedback(item, picked, items)} onContinue={proceed} />}
      </QuestionBody>
    </QuestionRun>
  );
}

/** A letter's two sounds, and whose each wrong pick is. */
export function soundsFeedback(item: TaughtLetter, picked: string[], items: TaughtLetter[]): SheetFeedback {
  const own = soundsOf(item);
  const mark = markSounds(item, picked);
  const strays = picked.filter((p) => !own.includes(p));
  return {
    result: mark === 'right' ? 'right' : 'missed',
    head: feedbackHead(mark === 'right', mark === 'close'),
    children: (
      <>
        <p>
          {item.name} (<He className="inline-he">{item.id}</He>) makes <Translit text={own[0]} /> and <Translit text={own[1]} />.
        </p>
        {strays.map((sound) => {
          const owner = soundOwner(sound, items);
          return (
            owner && (
              <p key={sound}>
                You picked <Translit text={sound} />, one of {owner.name}'s (<He className="inline-he">{owner.id}</He>) sounds.
              </p>
            )
          );
        })}
      </>
    ),
  };
}

/**
 * Above a words lesson's intro: how far along it is. Before the first round it
 * says up front that the practice is done more than once.
 */
function PracticeProgress({ lesson, record, completed, together }: { lesson: Lesson; record?: PracticeRecord; completed: boolean; together?: ReadTogether }) {
  const rounds = record?.rounds ?? 0;
  const key = completed ? 'practice.progress-complete' : rounds === 0 ? 'practice.progress-new' : 'practice.progress-started';
  return (
    <div className="practice-progress" data-testid="practice-progress">
      {/* The Practice tab's target, so a practice reads as one at a glance; its rings fill in as the rounds are done. */}
      <span className="practice-medal">
        <PracticeTarget stage={targetStage(rounds, lesson.rounds?.toComplete ?? 1, completed)} />
      </span>
      <div>
        <Markdown copy={ui(key)} />
        {/* Rounds done, best speed and how much has been read, as Practice's recommended card shows them. */}
        <PracticeStats lesson={lesson} record={record} completed={completed} together={together} />
      </div>
    </div>
  );
}
