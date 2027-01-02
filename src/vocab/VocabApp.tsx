// Vocab, the app's Vocab tab: a word lesson (a video, the word's card, a few
// questions), then a review that brings the word back later. It's drawn inside
// the app, under its top bar, which does its routing (the `vocab` route) and Esc.
//
//   /vocab                   The next word lesson and what's up for review, the other words ready to learn, and the learner's words
//   /vocab/verse             The verse of the day, today's day (days.ts), full screen: listen, then a word from it. Opened from the app's Home (VerseCard.tsx)
//   /vocab/verse/<n>         Day n's, to check any day without waiting for it (dev tools only, from "Verse day"). Only today's day counts as done
//   /vocab/<word>            A word lesson (Lesson.tsx): the video, or for a word with none, its card
//   /vocab/<word>/card       The word's card
//   /vocab/<word>/practice   The questions
//   /vocab/<word>/done       The end
//   /vocab/review            The review
//   /vocab/cards             The word card, every size, in every state (dev tools only)
//   /vocab/practice          The same, for words that aren't due: changes nothing
//
// The old /prototype/vocab addresses lead here (main.tsx).
//
// In dev tools (`npm run dev` and the PR previews), the tab has controls to try it
// at any point (DevControls), and "Show every word" lists every word and every word lesson on
// the tab, whatever the learner has done, to look over all of them.
//
// Its words and verse days are part of the learner's progress, saved and synced
// with the rest of it (App.tsx passes them in as `vocab`). Its dev controls (the
// clock and the stage) are kept on this device only (store.ts). Each thing
// finished here also adds a session, which counts toward the streak.

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type MouseEvent, type ReactNode } from 'react';
import { speaker } from '../audio/speaker';
import { DEV_TOOLS, DevChips, skipDayOne } from '../components/DevChips';
import type { RenderWhatsNext } from '../components/WhatsNext';
import { He } from '../components/Hebrew';
import { ui } from '../copy/content';
import { Markdown } from '../copy/Markdown';
import { shuffle } from '../engine/srs';
import type { SessionKind } from '../engine/sessions';
import type { Settings, VocabProgress } from '../engine/storage';
import { cloud } from '../cloud/cloud';
import type { StreakChange, StreakState } from '../engine/streak';
import { vocabCopy } from './copy';
import { Review } from './Review';
import { VerseOfTheDay } from './VerseOfTheDay';
import { DAYS, dayOf, READY_DAYS, todaysVerse, verseOfWord, type DayVerse } from './days';
import { vocabNext } from './next';
import { LESSON_STEPS, WordLessonScreen, type LessonStep } from './Lesson';
import { collect, dueWords, EMPTY_DEV, finishVerse, learn, LEVELS, levelOf, loadVocabDev, needsTranslit, progressOf, readingFor, reviewed, saveVocabDev, STAGES, toLearn, verseToday, whenDue, type Level, type Stage, type VocabDev, type VocabState } from './store';
import { EMPTY_VOCAB } from '../engine/storage';
import { TranslitShown, useTranslitShown } from './translit';
import { ArrowIcon, LevelMeter, LevelPlant, VocabCard, WordGrid, WordTile } from './VocabCard';
import { ELOHIM, LESSONS, lessonFor, nextLesson, SAMPLE_WORDS, wordById, WORDS, type LearnedWord, type WordLesson } from './words';
import './vocab.css';

const BASE = '/vocab';
const vocab = (key: string) => vocabCopy('vocab', key);

/** "Show every word", a dev chip on the tab: every word and word lesson listed there. Kept in this browser. */
const EVERY_KEY = 'hebrew-flashcards:vocab-show-every';
const everyListeners = new Set<() => void>();
function getEvery(): boolean {
  try {
    return localStorage.getItem(EVERY_KEY) === '1';
  } catch {
    return false;
  }
}
function setEvery(on: boolean): void {
  try {
    localStorage.setItem(EVERY_KEY, on ? '1' : '0');
  } catch {
    // not remembered across reloads
  }
  for (const l of everyListeners) l();
}
function useEvery(): boolean {
  const on = useSyncExternalStore((l) => {
    everyListeners.add(l);
    return () => void everyListeners.delete(l);
  }, getEvery);
  return DEV_TOOLS && on;
}

interface VocabAppProps {
  /** The path after /vocab/, '' for the tab (the `vocab` route's `screen`). */
  screen: string;
  /** Goes to another of its screens, by its whole path (/vocab/review). */
  go: (to: string) => void;
  /** Their words and verse days, from their saved progress. */
  vocab: VocabProgress;
  /** Changes them (saved and synced with the rest of their progress). */
  setVocab: (update: (vocab: VocabProgress) => VocabProgress) => void;
  /** A word was just collected, at this time (its record's `at`): the tab wears a dot until it's opened. */
  onCollected: (at: number) => void;
  /** The learner's own settings and lessons done, read only. */
  settings: Settings;
  lessons: Record<string, unknown>;
  /** Which visit to the screen this is: opening the one that's showing, as a What's next card can, starts it again. */
  visit: string;
  /** Whether the app's top bar is held back, while the verse of the day has the whole screen. */
  onHeld: (held: boolean) => void;
  /** Something was finished: today counts toward the learner's own streak. Returns how that changed it. */
  record: (kind: SessionKind, what: string) => StreakChange;
  streak: StreakState;
  whatsNext: RenderWhatsNext;
  /** Leaves the verse of the day, which opens from the app's Home: up a level, as Esc does. */
  onExit: () => void;
  /** Day 1's takeover is on (App.tsx): the verse has no way out, and says which account this is when signed in. */
  takeover?: { account?: { email: string; onSwitch: () => Promise<void> } };
}

export default function VocabApp({ screen, visit, go, vocab: saved, setVocab, onCollected, settings, lessons, onHeld, record, streak, whatsNext, onExit, takeover }: VocabAppProps) {
  const [dev, setDev] = useState(loadVocabDev);
  useEffect(() => saveVocabDev(dev), [dev]);
  const devRef = useRef(dev);
  devRef.current = dev;
  const state = useMemo<VocabState>(() => ({ ...saved, ...dev }), [saved, dev]);
  /** Changes their words or verse days, read by the dev clock. The dev controls change with setDev. */
  const setState = useCallback((update: (s: VocabState) => VocabState) => setVocab((v) => progressOf(update({ ...v, ...devRef.current }))), [setVocab]);
  useLayoutEffect(() => () => void speaker.stop(), [screen, visit]);

  const home = () => go(BASE);
  // The verse of the day is full screen, and its last page keeps the top bar back until its last step, What's next.
  const [verseBar, setVerseBar] = useState(false);
  useEffect(() => {
    setVerseBar(false);
  }, [screen, visit]);
  const verseScreen = verseScreenDay(screen);
  const held = verseScreen !== undefined && !verseBar;
  useEffect(() => {
    onHeld(held);
    return () => onHeld(false);
  }, [held, onHeld]);

  /** How the last thing finished changed the streak, for its end screen. */
  const [streakUp, setStreakUp] = useState<StreakChange | null>(null);
  const finish = (kind: SessionKind, what: string) => setStreakUp(record(kind, what));
  const ending = { streak, streakUp, whatsNext: (end: Parameters<RenderWhatsNext>[0]) => whatsNext({ vocab: vocabNext(state, lessons), ...end }) };
  /** Whether the verse's last page comes in a part at a time: on day 1 only. */
  const [stepped, setStepped] = useState(true);
  /**
   * This visit to the screen: when it was opened, and the day finished on it. The verse is the one for when it was
   * opened, and stays it once it's finished, so one left open past midnight doesn't turn into the next day's.
   */
  const opened = useRef<{ visit: string; at: number; finished?: DayVerse }>({ visit: '', at: 0 });
  if (opened.current.visit !== `${visit} ${screen}`) opened.current = { visit: `${visit} ${screen}`, at: Date.now() };
  /** The day the verse screen shows: the one its address names, or today's, or once they've run out, the last. */
  const day = (verseScreen && dayOf(verseScreen)) || opened.current.finished || todaysVerse(state, opened.current.at)?.verse || DAYS[READY_DAYS - 1];
  const finishDay = () => {
    opened.current.finished = day;
    finish('lesson', 'verse-of-the-day');
    // Day 1's page comes in a part at a time, as everything on it is new; from day 2 on it's all there at once.
    const first = day.day === 1;
    setStepped(first);
    if (!first) setVerseBar(true);
    // Only today's day counts as done: another day, opened to check it, doesn't move the learner on.
    setState((s) => (day.day === verseToday(s, Date.now()).day ? finishVerse(s, day.day, Date.now()) : s));
  };

  /** The day's word is collected. One they already had (its day opened again) isn't new. */
  const collectWord = () => {
    const at = Date.now();
    if (collect(state, day.word, at) !== state) onCollected(at);
    setState((s) => collect(s, day.word, at));
  };

  /** The words whose lesson's video has been watched to the end. Kept here, as a lesson's screen goes when another is shown. */
  const [watched, setWatched] = useState<readonly string[]>([]);
  const every = useEvery();
  const reading = readingFor(state.stage, lessons);
  /** Goes to the lesson on a word, for a word that has one. */
  const lessonOf = (id: string) => (lessonFor(id) ? () => go(`${BASE}/${id}`) : undefined);
  const inLesson = lessonScreen(screen);
  let shown: ReactNode;
  // Day 1 takes two plays for everyone. Days 2 and up take two until Full Sight Reading, then one.
  const plays = day.day === 1 || needsTranslit(state.stage, lessons) ? 2 : 1;
  if (verseScreen !== undefined) shown = <VerseOfTheDay key={`${visit} ${day.day} ${plays}`} day={day} plays={plays} locked={!!takeover && day.day === 1} account={takeover?.account} level={levelOf(state, day.word)} onCollect={collectWord} onClose={onExit} onFinish={finishDay} end={{ ...ending, stepped, onWhatsNext: () => setVerseBar(true) }} />;
  else if (inLesson)
    shown = (
      <WordLessonScreen
        key={inLesson.lesson.word.id}
        lesson={inLesson.lesson}
        step={inLesson.step}
        state={state}
        setState={setState}
        reading={reading}
        autoPlay={settings.autoPlay}
        onStep={(step) => go(`${BASE}/${inLesson.lesson.word.id}${step && `/${step}`}`)}
        onHome={home}
        onFinish={() => finish('lesson', `word-${inLesson.lesson.word.id}`)}
        {...ending}
        watched={watched.includes(inLesson.lesson.word.id)}
        onWatched={() => setWatched((ids) => [...ids, inLesson.lesson.word.id])}
      />
    );
  else if (screen === 'review')
    shown = (
      <Review
        key={`review ${reading} ${visit}`}
        reading={reading}
        state={state}
        queue={dueWords(state, Date.now())}
        autoPlay={settings.autoPlay}
        onReviewed={(id, missed) => setState((s) => reviewed(s, id, missed, Date.now()))}
        lessonOf={lessonOf}
        onFinish={() => finish('round', 'vocab-review')}
        {...ending}
      />
    );
  else if (screen === 'practice')
    shown = <Review key={`practice ${reading} ${visit}`} practice reading={reading} state={state} queue={shuffle(Object.keys(state.words).filter(wordById))} autoPlay={settings.autoPlay} onReviewed={() => {}} lessonOf={lessonOf} onFinish={() => finish('round', 'vocab-practice')} {...ending} />;
  else if (DEV_TOOLS && screen === 'cards') shown = <Cards onHome={home} />;
  else shown = <Home state={state} setState={setState} setDev={setDev} lessonOf={lessonOf} go={go} every={every} />;
  // Home has it among its controls; every other screen has it at the bottom right, to compare the two in place.
  const onHome = !SCREENS.has(screen) && !inLesson && verseScreen === undefined;
  const setStage = (stage: Stage) => setDev((d) => ({ ...d, stage }));

  return (
    <>
      <TranslitShown value={needsTranslit(state.stage, lessons)}>{shown}</TranslitShown>
      <DevChips>
        {onHome ? (
          <button
            type="button"
            className={`dev-chip ${every ? 'on' : ''}`}
            aria-pressed={every}
            title="Dev only: list every word and every word lesson here, whatever you've learned."
            onClick={() => setEvery(!every)}
          >
            {every ? 'Showing every word' : 'Show every word'}
          </button>
        ) : (
          <>
            {verseScreen !== undefined && <DayPicker day={day.day} go={go} className="dev-chip" />}
            <StagePicker stage={state.stage} onChange={setStage} className="dev-chip" />
          </>
        )}
      </DevChips>
    </>
  );
}

/** Vocab's screens other than its Home, the verse of the day and the word lessons, by their address after BASE. */
const SCREENS = new Set(['review', 'practice', 'cards']);

/**
 * Whether an address after BASE is the verse of the day's, and which day it names: 0 for "verse", today's,
 * and n for "verse/<n>", in dev tools only: elsewhere it's today's, and so is a day that isn't ready.
 */
function verseScreenDay(screen: string): number | undefined {
  if (screen === 'verse') return 0;
  const n = screen.match(/^verse\/(\d+)$/)?.[1];
  return n === undefined ? undefined : DEV_TOOLS && dayOf(Number(n)) ? Number(n) : 0;
}

/** Dev tools' "Verse day": opens any day's verse, to check it without waiting for it. */
function DayPicker({ day, go, className = '' }: { day: number; go: (to: string) => void; className?: string }) {
  return (
    <label className={`vocab-stage ${className}`}>
      {vocab('verse-day').text}
      <select value={day} onChange={(e) => go(`${BASE}/verse/${e.target.value}`)} data-testid="verse-day">
        {DAYS.map((d) => (
          <option key={d.day} value={d.day}>
            {d.day}: {d.ref}
          </option>
        ))}
      </select>
    </label>
  );
}

/** The word lesson and its screen an address after BASE is for: "tov/card". */
function lessonScreen(screen: string): { lesson: WordLesson; step: LessonStep } | undefined {
  const [id, step = '', ...rest] = screen.split('/');
  const lesson = lessonFor(id);
  const known = LESSON_STEPS.find((s) => s === step);
  return lesson && known !== undefined && rest.length === 0 ? { lesson, step: known } : undefined;
}

/** How far through the course the learner is, for trying Vocab as someone at another point in it. */
function StagePicker({ stage, onChange, className = '' }: { stage: Stage; onChange: (stage: Stage) => void; className?: string }) {
  return (
    <label className={`vocab-stage ${className}`}>
      {vocab('stage').text}
      <select value={stage} onChange={(e) => onChange(e.target.value as Stage)} data-testid="stage">
        {STAGES.map((s) => (
          <option key={s} value={s}>
            {vocab(`stage-${s}`).text}
          </option>
        ))}
      </select>
    </label>
  );
}

function VocabLink({ to, go, className, children }: { to: string; go: (to: string) => void; className: string; children: ReactNode }) {
  const onClick = (e: MouseEvent) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    go(to);
  };
  return (
    <a href={to} className={className} onClick={onClick}>
      {children}
    </a>
  );
}

const plural = (n: number, one: string) => `${n} ${one}${n === 1 ? '' : 's'}`;

/** The words with a word lesson, in the order they're taught. */
const LESSON_WORDS = LESSONS.map((l) => l.word);

/** A word ready to learn. All of it is the link to its lesson, with the next word lesson's arrow. */
function ReadyTile({ word, go }: { word: LearnedWord; go: (to: string) => void }) {
  const translit = useTranslitShown();
  return (
    <li data-word={word.id}>
      <VocabLink to={`${BASE}/${word.id}`} go={go} className="vocab-ready">
        <span className="vocab-ready-text">
          <He className="vocab-tile-he">{word.hebrew}</He>
          {translit && <span className="vocab-tile-translit">{word.translit}</span>}
          <span className="vocab-tile-meaning">{word.meaning}</span>
        </span>
        <span className="vocab-lesson-card-go" aria-hidden="true">
          <ArrowIcon />
        </span>
      </VocabLink>
    </li>
  );
}

/** The next word lesson and the review, the other words ready to learn, and the learner's words. `every`: also every word and word lesson there is (dev tools' "Show every word"). */
function Home({ state, setState, setDev, lessonOf, go, every }: { state: VocabState; setState: (update: (s: VocabState) => VocabState) => void; setDev: (update: (d: VocabDev) => VocabDev) => void; lessonOf: (id: string) => (() => void) | undefined; go: (to: string) => void; every: boolean }) {
  const now = Date.now();
  const due = dueWords(state, now).filter(wordById);
  const mine = Object.keys(state.words)
    .filter(wordById)
    .sort((a, b) => state.words[a].due - state.words[b].due);
  const next = nextLesson(state);
  const today = todaysVerse(state, now);
  // The other collected words, from the verse of the day, that aren't learned yet. The next one has the card at the top.
  const ready = toLearn(state).flatMap((id) => (id !== next?.word.id && lessonFor(id)?.word) || []);
  const translit = useTranslitShown();
  const nextFrom = next && verseOfWord(next.word.id);
  /** The verse that could bring the next word: today's, or tomorrow's once today's is done. */
  const coming = today && (today.done ? dayOf(today.day + 1) : today.verse);
  // The next word's lesson. With none waiting, where the next word comes from. Nothing once the ready days have run
  // out, or when they already know the word that verse brings.
  const lesson = next ? (
    <VocabLink to={`${BASE}/${next.word.id}`} go={go} className="vocab-lesson-card">
      <span className="vocab-lesson-card-text">
        <span className="vocab-label">{vocab('lesson-next').text}</span>
        <span className="vocab-lesson-card-word" data-testid="next-lesson">
          <He>{next.word.hebrew}</He> {translit && <span className="vocab-lesson-card-translit">{next.word.translit}</span>}
        </span>
        <span className="vocab-lesson-card-parts">{nextFrom ? vocab('collected-status').text.replace('{verse}', nextFrom) : vocab(next.video ? 'next-word-video' : 'next-word-card').text}</span>
      </span>
      <span className="vocab-lesson-card-go" aria-hidden="true">
        <ArrowIcon />
      </span>
    </VocabLink>
  ) : !today || !coming || state.words[coming.word] ? null : !today.done ? (
    <VocabLink to={`${BASE}/verse`} go={go} className="vocab-lesson-card">
      <span className="vocab-lesson-card-text" data-testid="next-from-verse">
        <span className="vocab-label">{vocab('next-verse').text}</span>
        <span className="vocab-lesson-card-verse">{today.verse.ref}</span>
        <span className="vocab-lesson-card-parts">{vocab('lesson-from-verse').text}</span>
      </span>
      <span className="vocab-lesson-card-go" aria-hidden="true">
        <ArrowIcon />
      </span>
    </VocabLink>
  ) : (
    <div className="vocab-review-card none" data-testid="next-tomorrow">
      <span className="vocab-label">{vocab('lesson-next').text}</span>
      <Markdown copy={vocab('lesson-tomorrow')} />
    </div>
  );
  const review =
    due.length > 0 ? (
      <VocabLink to={`${BASE}/review`} go={go} className="vocab-review-card">
        <span className="vocab-review-card-title" data-testid="due">
          {due.length === 1 ? vocab('review-one').text : vocab('next-review-title').text.replace('{n}', String(due.length))}
        </span>
        <span className="vocab-review-card-text">{vocab('review-ready').text}</span>
        <span className="vocab-review-card-go">Review</span>
      </VocabLink>
    ) : (
      <div className="vocab-review-card none">
        <span className="vocab-label">Review</span>
        <Markdown copy={vocab(mine.length > 0 ? 'review-none' : 'review-empty')} />
        {mine.length > 0 && (
          <button type="button" className="secondary" onClick={() => go(`${BASE}/practice`)}>
            Practice anyway
          </button>
        )}
      </div>
    );
  return (
    <div className="home vocab-home" data-testid="vocab-home">
      <h2 className="home-title">{ui('title.vocab').text.trim()}</h2>
      {/* Whichever there's something to do in comes first. */}
      <div className="vocab-home-cards">
        {due.length > 0 ? review : lesson}
        {due.length > 0 ? lesson : review}
      </div>
      {ready.length > 0 && (
        <section className="vocab-ready-words" aria-labelledby="vocab-ready-title">
          <h3 id="vocab-ready-title" className="vocab-home-title">
            <LevelPlant level="new" />
            {vocab('ready-to-learn').text}
          </h3>
          <WordGrid testId="ready-to-learn">
            {ready.map((word) => (
              <ReadyTile key={word.id} word={word} go={go} />
            ))}
          </WordGrid>
        </section>
      )}
      <h3 className="vocab-home-title">{vocab('your-words').text}</h3>
      {mine.length === 0 ? (
        <Markdown copy={vocab('no-words')} className="muted" />
      ) : (
        <>
          <p className="vocab-count">{plural(mine.length, 'word')}</p>
          <WordGrid testId="your-words">
            {mine.map((id) => (
              <WordTile key={id} word={wordById(id)!} level={levelOf(state, id)} due={whenDue(state, id, now)} onLesson={lessonOf(id)} />
            ))}
          </WordGrid>
        </>
      )}

      {every && <Every state={state} lessonOf={lessonOf} go={go} />}

      {DEV_TOOLS && <DevControls state={state} setState={setState} setDev={setDev} go={go} />}
    </div>
  );
}

/** Dev tools' controls, under the learner's words: how far through the course to treat them as being, the clock, sample words, every day's verse, and Start over. */
function DevControls({ state, setState, setDev, go }: { state: VocabState; setState: (update: (s: VocabState) => VocabState) => void; setDev: (update: (d: VocabDev) => VocabDev) => void; go: (to: string) => void }) {
  /** Their words and verse days gone, here and in their account, and the clock back to now: day 1's takeover is back, skipped or not. Does nothing while the account can't be reached. */
  const startOver = () => {
    if (!cloud.resetVocab()) return;
    skipDayOne(false);
    setState(() => ({ ...EMPTY_VOCAB, ...EMPTY_DEV }));
    setDev((d) => ({ ...EMPTY_DEV, stage: d.stage }));
  };
  return (
    <section className="vocab-controls" aria-label="Dev controls">
      <Markdown copy={vocab('controls')} className="small muted" />
      <StagePicker stage={state.stage} onChange={(stage) => setDev((d) => ({ ...d, stage }))} />
      <div className="row">
        <button type="button" onClick={() => setDev((d) => ({ ...d, daysAhead: d.daysAhead + 1 }))}>
          Skip ahead a day
        </button>
        <button type="button" onClick={() => setDev((d) => ({ ...d, hoursAhead: d.hoursAhead + 1 }))}>
          Skip ahead an hour
        </button>
        <button type="button" onClick={() => setState((s) => learn(s, SAMPLE_WORDS.map((w) => w.id), Date.now()))}>
          Add {SAMPLE_WORDS.length} sample words
        </button>
        <button type="button" onClick={() => go(`${BASE}/cards`)}>
          Every word card
        </button>
      </div>
      <VerseDays state={state} go={go} />
      <div className="row">
        <button type="button" onClick={startOver}>
          Start over
        </button>
      </div>
      {state.daysAhead + state.hoursAhead > 0 && (
        <p className="small muted" data-testid="days-ahead">
          It's {[state.daysAhead > 0 && plural(state.daysAhead, 'day'), state.hoursAhead > 0 && plural(state.hoursAhead, 'hour')].filter(Boolean).join(' and ')} from now in here.
        </p>
      )}
    </section>
  );
}

/** Every day of the verse of the day, to open any of them without waiting for it, and which one is today. */
function VerseDays({ state, go }: { state: VocabState; go: (to: string) => void }) {
  const today = todaysVerse(state, Date.now());
  return (
    <div className="vocab-verse-days" data-testid="verse-days">
      <p className="small muted" data-testid="verse-today">
        {today ? `Verse of the day: day ${today.day} today${today.done ? ', done' : ''}.` : `Verse of the day: all ${READY_DAYS} days done, so its card is put away.`}
      </p>
      <div className="row">
        {DAYS.map((d) => (
          <button key={d.day} type="button" onClick={() => go(`${BASE}/verse/${d.day}`)}>
            Day {d.day}
          </button>
        ))}
      </div>
    </div>
  );
}

/** Dev tools' "Show every word": every word lesson, then every word, each as far as the learner has it. */
function Every({ state, lessonOf, go }: { state: VocabState; lessonOf: (id: string) => (() => void) | undefined; go: (to: string) => void }) {
  const now = Date.now();
  const translit = useTranslitShown();
  return (
    <section className="vocab-every" aria-label={vocab('every').text.trim()} data-testid="vocab-every">
      <Markdown copy={vocab('every')} className="vocab-every-note small muted" />
      <h3 className="vocab-count">{plural(LESSON_WORDS.length, 'word lesson')}</h3>
      <ol className="vocab-every-lessons" data-testid="every-lesson">
        {LESSON_WORDS.map((word, i) => (
          <li key={word.id}>
            <VocabLink to={`${BASE}/${word.id}`} go={go} className="vocab-every-lesson">
              <span className="vocab-every-lesson-n">{i + 1}</span>
              <He className="vocab-every-lesson-he">{word.hebrew}</He>
              <span className="vocab-every-lesson-text">
                {translit && <span className="vocab-every-lesson-translit">{word.translit}</span>}
                <span className="vocab-every-lesson-meaning">{word.meaning}</span>
              </span>
              <LevelMeter level={levelOf(state, word.id)} />
              <span className="vocab-every-lesson-go" aria-hidden="true">
                <ArrowIcon />
              </span>
            </VocabLink>
          </li>
        ))}
      </ol>
      <h3 className="vocab-count">{plural(WORDS.length, 'word')}</h3>
      <WordGrid testId="every-word">
        {WORDS.map((word) => (
          <WordTile key={word.id} word={word} level={levelOf(state, word.id)} due={state.words[word.id] && whenDue(state, word.id, now)} meaning onLesson={lessonOf(word.id)} />
        ))}
      </WordGrid>
    </section>
  );
}

/** When a sample word of each level is back, to show on its card. */
const SAMPLE_DUE: Record<Level, string | undefined> = { new: undefined, learning: 'now', familiar: 'in 5 days', known: 'in 21 days' };

/** The word card in every state, each size of it, to compare them. */
function Cards({ onHome }: { onHome: () => void }) {
  const [level, setLevel] = useState<Level>('learning');
  return (
    <div className="lesson vocab-cards" data-testid="vocab-cards">
      <h2>{vocab('cards').text}</h2>
      <h3>{vocab('cards-tiles').text}</h3>
      <WordGrid>
        {LEVELS.map((l, i) => (
          <WordTile key={l} word={WORDS[i]} level={l} due={SAMPLE_DUE[l]} />
        ))}
      </WordGrid>
      <h3>{vocab('cards-tiles-shown').text}</h3>
      <WordGrid>
        {LEVELS.slice(1).map((l, i) => (
          <WordTile key={l} word={WORDS[i + 1]} level={l} due={SAMPLE_DUE[l]} meaning />
        ))}
      </WordGrid>
      <h3>{vocab('cards-medium').text}</h3>
      <div className="vocab-mediums">
        {LEVELS.map((l, i) => (
          <VocabCard key={l} word={WORDS[i]} level={l} due={SAMPLE_DUE[l]} size="medium" />
        ))}
      </div>
      <h3>{vocab('cards-long').text}</h3>
      <div className="row vocab-level-picker">
        {LEVELS.map((l) => (
          <button key={l} type="button" aria-pressed={l === level} onClick={() => setLevel(l)}>
            {vocab(`level-${l}`).text}
          </button>
        ))}
      </div>
      <VocabCard word={ELOHIM} level={level} due={SAMPLE_DUE[level]} />
      <div className="row">
        <button type="button" className="secondary" onClick={onHome}>
          Your words
        </button>
      </div>
    </div>
  );
}
