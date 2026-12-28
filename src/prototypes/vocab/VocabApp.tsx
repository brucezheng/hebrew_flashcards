// Vocab, the app's Vocab tab: a word lesson (a video, the word's card, a few
// questions), then a review that brings the word back later. Still a
// prototype, so dev tools only (`npm run dev` and the PR previews): App.tsx
// only loads this in those builds, and only shows the tab there, so the live
// site doesn't have it. It's drawn inside the app, under its top bar, which
// does its routing (the `vocab` route) and Esc.
//
//   /vocab                   The learner's words, and what's up for review
//   /vocab/verse             The verse of the day, day one, full screen: listen, then a word from it
//   /vocab/elohim            The lesson: the video
//   /vocab/elohim/card       The word's card
//   /vocab/elohim/practice   The questions
//   /vocab/elohim/done       The end
//   /vocab/review            The review
//   /vocab/cards             The word card, every size, in every state
//   /vocab/practice          The same, for words that aren't due: changes nothing
//
// The old /prototype/vocab addresses lead here (main.tsx).
//
// In dev tools, "Show every word" lists every word and every word lesson on
// the tab, whatever the learner has done, to look over all of them.
//
// Its words are saved apart from the learner's real progress (store.ts), which
// it never writes to.

import { useEffect, useLayoutEffect, useState, useSyncExternalStore, type MouseEvent, type ReactNode } from 'react';
import { speaker } from '../../audio/speaker';
import { Confetti } from '../../components/Confetti';
import { DevChips } from '../../components/DevChips';
import { He } from '../../components/Hebrew';
import { LessonFooter, LessonProgress } from '../../components/LessonProgress';
import { Markdown } from '../../copy/Markdown';
import { shuffle } from '../../engine/srs';
import type { Settings } from '../../engine/storage';
import { protoCopy } from './copy';
import { Questions } from './Practice';
import { Review } from './Review';
import { VerseOfTheDay } from './VerseOfTheDay';
import { CollectPanel } from './CollectPanel';
import { DAY_ONE, dayVerse } from './dayVerse';
import { collect, dueWords, EMPTY, learn, LEVELS, levelOf, needsTranslit, parseVocab, readingFor, reviewed, STAGES, STORE_KEY, whenDue, type Level, type Stage, type VocabState } from './store';
import { SayPill, TranslitShown, useTranslitShown } from './translit';
import { Video } from './Video';
import { ArrowIcon, CheckIcon, LevelMeter, VocabCard, WordGrid, WordTile } from './VocabCard';
import { ELOHIM, ELOHIM_QUESTIONS, ELOHIM_VIDEO, SAMPLE_WORDS, wordById, WORDS } from './words';
import './vocab.css';

const BASE = '/vocab';
const vocab = (key: string) => protoCopy('vocab', key);
const elohim = (key: string | null) => protoCopy('elohim', key);
const verse = (key: string) => protoCopy('verse', key);

function load(): VocabState {
  try {
    return parseVocab(localStorage.getItem(STORE_KEY));
  } catch {
    return EMPTY;
  }
}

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
  return useSyncExternalStore((l) => {
    everyListeners.add(l);
    return () => void everyListeners.delete(l);
  }, getEvery);
}

interface VocabAppProps {
  /** The path after /vocab/, '' for the tab (the `vocab` route's `screen`). */
  screen: string;
  /** Goes to another of its screens, by its whole path (/vocab/review). */
  go: (to: string) => void;
  /** The learner's own settings and lessons done, read only. */
  settings: Settings;
  lessons: Record<string, unknown>;
  /** Whether the app's top bar is held back, while the verse of the day has the whole screen. */
  onHeld: (held: boolean) => void;
}

export default function VocabApp({ screen, go, settings, lessons, onHeld }: VocabAppProps) {
  const [state, setState] = useState(load);
  useEffect(() => {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(state));
    } catch {
      // not remembered across reloads
    }
  }, [state]);
  useLayoutEffect(() => () => void speaker.stop(), [screen]);

  const home = () => go(BASE);
  // The verse of the day is full screen, and its last page keeps the top bar back until its last step, What's next.
  const [verseBar, setVerseBar] = useState(false);
  /** How many times the debug panel has skipped to the verse's word: each starts the verse again from there. */
  const [skips, setSkips] = useState(0);
  useEffect(() => {
    setVerseBar(false);
    setSkips(0);
  }, [screen]);
  const held = screen === 'verse' && !verseBar;
  useEffect(() => {
    onHeld(held);
    return () => onHeld(false);
  }, [held, onHeld]);

  const every = useEvery();
  // Doing the lesson again, or coming back to the video, doesn't mean watching it all again.
  const [watched, setWatched] = useState(false);
  const lesson = `${BASE}/${ELOHIM.id}`;
  const reading = readingFor(state.stage, lessons);
  /** When the lesson's word is back, once it's learned. */
  const back = state.words[ELOHIM.id] ? whenDue(state, ELOHIM.id, Date.now()) : undefined;
  /** Goes to the lesson on a word. Only elohim has one so far. */
  const lessonOf = (id: string) => (id === ELOHIM.id ? () => go(lesson) : undefined);
  let shown: ReactNode;
  if (screen === 'verse') shown = <VerseOfTheDay key={skips} atWord={skips > 0} day={DAY_ONE} onCollect={() => setState((s) => collect(s, DAY_ONE.word))} onClose={home} onLearn={() => go(`${BASE}/${DAY_ONE.word}`)} onWhatsNext={() => setVerseBar(true)} />;
  else if (screen === 'elohim') shown = <Watch watched={watched || !!state.words[ELOHIM.id]} onWatched={() => setWatched(true)} onBack={home} onNext={() => go(`${lesson}/card`)} />;
  else if (screen === 'elohim/card') shown = <WordCard level={levelOf(state, ELOHIM.id)} due={back} autoPlay={settings.autoPlay} onBack={() => go(lesson)} onNext={() => go(`${lesson}/practice`)} />;
  else if (screen === 'elohim/practice')
    shown = (
      <Questions
        // Another stage in the controls starts it over, with that stage's questions.
        key={`practice ${reading}`}
        label="Elohim · practice"
        // Reading it comes first, as in a review: the answers after it say how it sounds.
        questions={reading ? [{ kind: 'read', word: ELOHIM.id, how: reading }, ...ELOHIM_QUESTIONS] : ELOHIM_QUESTIONS}
        autoPlay={settings.autoPlay}
        onDone={() => {
          setState((s) => learn(s, [ELOHIM.id], Date.now()));
          go(`${lesson}/done`);
        }}
      />
    );
  else if (screen === 'elohim/done') shown = <Done state={state} onAgain={() => go(lesson)} onHome={home} />;
  else if (screen === 'review')
    shown = (
      <Review
        key={`review ${reading}`}
        reading={reading}
        state={state}
        queue={dueWords(state, Date.now())}
        autoPlay={settings.autoPlay}
        onReviewed={(id, missed) => setState((s) => reviewed(s, id, missed, Date.now()))}
        lessonOf={lessonOf}
        onHome={home}
      />
    );
  else if (screen === 'practice')
    shown = <Review key={`practice ${reading}`} practice reading={reading} state={state} queue={shuffle(Object.keys(state.words).filter(wordById))} autoPlay={settings.autoPlay} onReviewed={() => {}} lessonOf={lessonOf} onHome={home} />;
  else if (screen === 'cards') shown = <Cards onHome={home} />;
  else shown = <Home state={state} setState={setState} lessonOf={lessonOf} go={go} every={every} />;
  // Home has it among its controls; every other screen has it at the bottom right, to compare the two in place.
  const onHome = !SCREENS.has(screen);
  const setStage = (stage: Stage) => setState((s) => ({ ...s, stage }));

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
            {screen === 'verse' && (
              <CollectPanel
                onSkip={() => {
                  setVerseBar(false);
                  setSkips((n) => n + 1);
                }}
              />
            )}
            <StagePicker stage={state.stage} onChange={setStage} className="dev-chip" />
          </>
        )}
      </DevChips>
    </>
  );
}

/** The prototype's screens other than its Home, by their address after BASE. */
const SCREENS = new Set(['verse', 'elohim', 'elohim/card', 'elohim/practice', 'elohim/done', 'review', 'practice', 'cards']);

/** How far through the course the learner is, for trying the prototype as someone at another point in it. */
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
const LESSON_WORDS = [ELOHIM];

/** The learner's words, the word lesson and the review. `every`: also every word and word lesson there is (dev tools' "Show every word"). */
function Home({ state, setState, lessonOf, go, every }: { state: VocabState; setState: (update: (s: VocabState) => VocabState) => void; lessonOf: (id: string) => (() => void) | undefined; go: (to: string) => void; every: boolean }) {
  const now = Date.now();
  const due = dueWords(state, now).filter(wordById);
  const mine = Object.keys(state.words)
    .filter(wordById)
    .sort((a, b) => state.words[a].due - state.words[b].due);
  const learned = !!state.words[ELOHIM.id];
  // Collected words, from the verse of the day, aren't learned yet: they come first, as New.
  const yours = [...state.collected.filter(wordById), ...mine];
  const translit = useTranslitShown();
  const lesson = (
    <VocabLink to={`${BASE}/${ELOHIM.id}`} go={go} className="vocab-lesson-card">
      <span className="vocab-lesson-card-text">
        <span className="vocab-label">{vocab(learned ? 'lesson-again' : 'lesson-next').text}</span>
        <span className="vocab-lesson-card-word">
          <He>{ELOHIM.hebrew}</He> {translit && <span className="vocab-lesson-card-translit">{ELOHIM.translit}</span>}
        </span>
        <span className="vocab-lesson-card-parts">{vocab(!learned && state.collected.includes(ELOHIM.id) ? 'collected-status' : 'lesson-parts').text}</span>
      </span>
      <span className="vocab-lesson-card-go" aria-hidden="true">
        <ArrowIcon />
      </span>
    </VocabLink>
  );
  const review =
    due.length > 0 ? (
      <VocabLink to={`${BASE}/review`} go={go} className="vocab-review-card">
        <span className="vocab-label">Review</span>
        <span className="vocab-review-card-title" data-testid="due">
          {plural(due.length, 'word')} ready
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
      <h2 className="home-title">{vocab('your-words').text}</h2>
      <VocabLink to={`${BASE}/verse`} go={go} className="vocab-lesson-card votd-home-card">
        <span className="vocab-lesson-card-text">
          <span className="vocab-label">Verse of the day · Day 1</span>
          <span className="votd-home-card-ref">{dayVerse(DAY_ONE).line.ref}</span>
          <span className="vocab-lesson-card-parts">{verse('home').text}</span>
        </span>
        <span className="vocab-lesson-card-go" aria-hidden="true">
          <ArrowIcon />
        </span>
      </VocabLink>
      {/* Whichever there's something to do in comes first. */}
      <div className="vocab-home-cards">
        {due.length > 0 ? review : lesson}
        {due.length > 0 ? lesson : review}
      </div>
      {yours.length === 0 ? (
        <Markdown copy={vocab('no-words')} className="muted" />
      ) : (
        <>
          <h3 className="vocab-count">
            {plural(yours.length, 'word')}
            {mine.length > 1 && `, ${vocab('soonest-first').text.trim()}`}
          </h3>
          <WordGrid testId="your-words">
            {yours.map((id) => (
              <WordTile key={id} word={wordById(id)!} level={levelOf(state, id)} due={state.words[id] && whenDue(state, id, now)} onLesson={lessonOf(id)} />
            ))}
          </WordGrid>
        </>
      )}

      {every && <Every state={state} lessonOf={lessonOf} go={go} />}

      <section className="vocab-controls" aria-label="Prototype controls">
        <Markdown copy={vocab('controls')} className="small muted" />
        <StagePicker stage={state.stage} onChange={(stage) => setState((s) => ({ ...s, stage }))} />
        <div className="row">
          <button type="button" onClick={() => setState((s) => ({ ...s, daysAhead: s.daysAhead + 1 }))}>
            Skip ahead a day
          </button>
          <button type="button" onClick={() => setState((s) => ({ ...s, hoursAhead: s.hoursAhead + 1 }))}>
            Skip ahead an hour
          </button>
          <button type="button" onClick={() => setState((s) => learn(s, SAMPLE_WORDS.map((w) => w.id), Date.now()))}>
            Add {SAMPLE_WORDS.length} sample words
          </button>
          <button type="button" onClick={() => go(`${BASE}/cards`)}>
            Every word card
          </button>
          <button type="button" onClick={() => setState((s) => ({ ...EMPTY, stage: s.stage }))}>
            Start over
          </button>
        </div>
        {state.daysAhead + state.hoursAhead > 0 && (
          <p className="small muted" data-testid="days-ahead">
            It's {[state.daysAhead > 0 && plural(state.daysAhead, 'day'), state.hoursAhead > 0 && plural(state.hoursAhead, 'hour')].filter(Boolean).join(' and ')} from now in here.
          </p>
        )}
      </section>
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

const STEPS = ['watch', 'meet', 'practice'] as const;

/** The top of a lesson's page: a segment for each of its three parts, and which one this is (as a lesson's pages have in the app). */
function LessonTop({ step }: { step: number }) {
  return <LessonProgress at={step} parts={STEPS.length} name={vocab(`step-${STEPS[step - 1]}`).text.trim()} count={`part ${step} of ${STEPS.length}`} lesson={vocab('lesson-name').text.trim()} />;
}

/** Back and on, pinned to the foot of a lesson's page. `hint`: why the way on is closed. */
function LessonNav({ onBack, onNext, next, hint }: { onBack: () => void; onNext: () => void; next: string; hint?: ReactNode }) {
  return (
    <LessonFooter onBack={onBack}>
      {hint}
      <button type="button" className="primary" onClick={onNext} disabled={!!hint}>
        {next}
      </button>
    </LessonFooter>
  );
}

/** Step 1: BibleProject's video (Video.tsx). */
function Watch({ watched, onWatched, onBack, onNext }: { watched: boolean; onWatched: () => void; onBack: () => void; onNext: () => void }) {
  /** The video can't be played here, so it can't be what the way on waits for. */
  const [unplayable, setUnplayable] = useState(false);
  return (
    <div className="lesson vocab-lesson" data-testid="vocab-watch">
      <LessonTop step={1} />
      <div className="vocab-lesson-hero">
        <h2>
          <He>{ELOHIM.hebrew}</He>
        </h2>
        <SayPill word={ELOHIM} />
      </div>
      <Markdown copy={elohim(null)} className="prose" />
      <Video video={ELOHIM_VIDEO} credit={elohim('Video credit')} about={elohim('Video about')} description={elohim('Video description')} onEnd={onWatched} onUnplayable={() => setUnplayable(true)} />
      <LessonNav onBack={onBack} onNext={onNext} next="Next: the word" hint={!watched && !unplayable && <Markdown copy={vocab('watch-first')} className="vocab-foot-hint" />} />
    </div>
  );
}

/** Step 2: the word itself, and where it turns up. */
function WordCard({ level, due, autoPlay, onBack, onNext }: { level: Level; due?: string; autoPlay: boolean; onBack: () => void; onNext: () => void }) {
  useEffect(() => {
    if (autoPlay) speaker.speak(ELOHIM.hebrew);
  }, [autoPlay]);
  return (
    <div className="lesson vocab-lesson" data-testid="vocab-card">
      <LessonTop step={2} />
      <VocabCard word={ELOHIM} level={level} due={due} />
      <LessonNav onBack={onBack} onNext={onNext} next="Next: practice" />
    </div>
  );
}

/** The gaps between a word's reviews, each wider than the last: how far apart, not how many days. */
const PATH = [1, 2, 3, 5];

function Done({ state, onAgain, onHome }: { state: VocabState; onAgain: () => void; onHome: () => void }) {
  const when = state.words[ELOHIM.id] ? whenDue(state, ELOHIM.id, Date.now()) : undefined;
  return (
    <div className="session-done vocab-done" data-testid="vocab-done">
      <Confetti variant="fall" />
      <span className="vocab-done-check" aria-hidden="true">
        <CheckIcon />
      </span>
      <h2>Word learned</h2>
      <VocabCard word={ELOHIM} level={levelOf(state, ELOHIM.id)} due={when} size="brief" />
      <Markdown copy={elohim('Complete')} className="prose vocab-done-text" />
      {when && (
        <div className="vocab-path">
          <div className="vocab-path-line" aria-hidden="true">
            <i className="now" />
            {PATH.map((gap) => (
              <span key={gap} style={{ flexGrow: gap }}>
                <i />
              </span>
            ))}
          </div>
          <p>{vocab('next-review').text.replace('{when}', when)}</p>
        </div>
      )}
      <div className="vocab-done-actions">
        <button type="button" className="primary" onClick={onHome}>
          Your words
        </button>
        <button type="button" className="secondary" onClick={onAgain}>
          Repeat lesson
        </button>
      </div>
    </div>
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
      <h3>{vocab('cards-brief').text}</h3>
      <VocabCard word={ELOHIM} level={level} due={SAMPLE_DUE[level]} size="brief" />
      <div className="row">
        <button type="button" className="secondary" onClick={onHome}>
          Your words
        </button>
      </div>
    </div>
  );
}
