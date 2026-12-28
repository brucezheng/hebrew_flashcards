// A prototype of vocab: a word lesson (a video, the word's card, a few
// questions), then a review that brings the word back later. Dev tools only
// (`npm run dev` and the PR previews): main.tsx only loads this in those
// builds, so the live site doesn't have it, and nothing in the app links to it
// but a dev chip on Home.
//
//   /prototype/vocab                   The learner's words, and what's up for review
//   /prototype/vocab/elohim            The lesson: the video
//   /prototype/vocab/elohim/card       The word's card
//   /prototype/vocab/elohim/practice   The questions
//   /prototype/vocab/elohim/done       The end
//   /prototype/vocab/review            The review
//   /prototype/vocab/cards             The word card, every size, in every state
//   /prototype/vocab/practice          The same, for words that aren't due: changes nothing
//
// Its words are saved apart from the learner's real progress (store.ts), which
// it never writes to.

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react';
import { speaker } from '../../audio/speaker';
import { Confetti } from '../../components/Confetti';
import { He } from '../../components/Hebrew';
import { CopyEditToggle } from '../../copy/editor';
import { Markdown } from '../../copy/Markdown';
import { shuffle } from '../../engine/srs';
import { loadState } from '../../engine/storage';
import { protoCopy } from './copy';
import { Questions } from './Practice';
import { Review } from './Review';
import { dueWords, EMPTY, learn, LEVELS, levelOf, needsTranslit, parseVocab, readingFor, reviewed, STAGES, STORE_KEY, whenDue, type Level, type Stage, type VocabState } from './store';
import { SayPill, TranslitShown, useTranslitShown } from './translit';
import { ArrowIcon, CheckIcon, VocabCard, WordGrid, WordTile } from './VocabCard';
import { ELOHIM, ELOHIM_QUESTIONS, ELOHIM_VIDEO, SAMPLE_WORDS, wordById, WORDS } from './words';
import './vocab.css';

const BASE = '/prototype/vocab';
const vocab = (key: string) => protoCopy('vocab', key);
const elohim = (key: string | null) => protoCopy('elohim', key);

/** Links and Back between the prototype's own screens. */
function usePath(): [string, (to: string) => void] {
  const [path, setPath] = useState(() => window.location.pathname);
  useEffect(() => {
    const onPop = () => setPath(window.location.pathname);
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);
  const go = useCallback((to: string) => {
    window.history.pushState(null, '', to);
    setPath(to);
  }, []);
  return [path.replace(/\/+$/, ''), go];
}

function load(): VocabState {
  try {
    return parseVocab(localStorage.getItem(STORE_KEY));
  } catch {
    return EMPTY;
  }
}

export default function VocabApp() {
  const [path, go] = usePath();
  const [state, setState] = useState(load);
  // The learner's own settings and lessons done, read only.
  const [{ settings, lessons }] = useState(loadState);
  useEffect(() => {
    speaker.rate = settings.speechRate;
  }, [settings]);
  useEffect(() => {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(state));
    } catch {
      // not remembered across reloads
    }
  }, [state]);
  useLayoutEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
    return () => void speaker.stop();
  }, [path]);

  const home = () => go(BASE);
  const screen = path.slice(BASE.length + 1);
  // Esc leaves, as everywhere in the app.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !(e.target instanceof HTMLTextAreaElement)) go(BASE);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [go]);
  useEffect(() => {
    document.title = 'Vocab prototype';
  }, []);

  // Doing the lesson again, or coming back to the video, doesn't mean watching it all again.
  const [watched, setWatched] = useState(false);
  const lesson = `${BASE}/${ELOHIM.id}`;
  const reading = readingFor(state.stage, lessons);
  /** When the lesson's word is back, once it's learned. */
  const back = state.words[ELOHIM.id] ? whenDue(state, ELOHIM.id, Date.now()) : undefined;
  let shown: ReactNode;
  if (screen === 'elohim') shown = <Watch watched={watched || !!state.words[ELOHIM.id]} onWatched={() => setWatched(true)} onBack={home} onNext={() => go(`${lesson}/card`)} />;
  else if (screen === 'elohim/card') shown = <WordCard level={levelOf(state, ELOHIM.id)} due={back} autoPlay={settings.autoPlay} onBack={() => go(lesson)} onNext={() => go(`${lesson}/practice`)} />;
  else if (screen === 'elohim/practice')
    shown = (
      <Questions
        // Another stage in the controls starts it over, with that stage's questions.
        key={`practice ${reading}`}
        label="Elohim · practice"
        questions={reading ? [...ELOHIM_QUESTIONS, { kind: 'read', word: ELOHIM.id, how: reading }] : ELOHIM_QUESTIONS}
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
        onHome={home}
      />
    );
  else if (screen === 'practice')
    shown = <Review key={`practice ${reading}`} practice reading={reading} state={state} queue={shuffle(Object.keys(state.words).filter(wordById))} autoPlay={settings.autoPlay} onReviewed={() => {}} onHome={home} />;
  else if (screen === 'cards') shown = <Cards onHome={home} />;
  else shown = <Home state={state} setState={setState} go={go} />;
  // Home has it among its controls; every other screen has it at the bottom right, to compare the two in place.
  const onHome = !SCREENS.has(screen);
  const setStage = (stage: Stage) => setState((s) => ({ ...s, stage }));

  return (
    <div className="app vocab">
      <header className="top">
        <VocabLink to={BASE} go={go} className="brand">
          <He>עִבְרִית</He> <span className="brand-text">Vocab</span>
          <span className="vocab-tag">Prototype</span>
        </VocabLink>
        <a className="vocab-exit" href="/">
          Back to the app
        </a>
      </header>
      <main>
        <TranslitShown value={needsTranslit(state.stage, lessons)}>{shown}</TranslitShown>
      </main>
      <div className="dev-chips">
        {!onHome && <StagePicker stage={state.stage} onChange={setStage} className="dev-chip" />}
        {import.meta.env.DEV && <CopyEditToggle />}
      </div>
    </div>
  );
}

/** The prototype's screens other than its Home, by their address after BASE. */
const SCREENS = new Set(['elohim', 'elohim/card', 'elohim/practice', 'elohim/done', 'review', 'practice', 'cards']);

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

/** The learner's words, the word lesson and the review. */
function Home({ state, setState, go }: { state: VocabState; setState: (update: (s: VocabState) => VocabState) => void; go: (to: string) => void }) {
  const now = Date.now();
  const due = dueWords(state, now).filter(wordById);
  const mine = Object.keys(state.words)
    .filter(wordById)
    .sort((a, b) => state.words[a].due - state.words[b].due);
  const learned = !!state.words[ELOHIM.id];
  const translit = useTranslitShown();
  const lesson = (
    <VocabLink to={`${BASE}/${ELOHIM.id}`} go={go} className="vocab-lesson-card">
      <span className="vocab-lesson-card-text">
        <span className="vocab-label">{vocab(learned ? 'lesson-again' : 'lesson-next').text}</span>
        <span className="vocab-lesson-card-word">
          <He>{ELOHIM.hebrew}</He> {translit && <span className="vocab-lesson-card-translit">{ELOHIM.translit}</span>}
        </span>
        <span className="vocab-lesson-card-parts">{vocab('lesson-parts').text}</span>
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
      {/* Whichever there's something to do in comes first. */}
      <div className="vocab-home-cards">
        {due.length > 0 ? review : lesson}
        {due.length > 0 ? lesson : review}
      </div>
      {mine.length === 0 ? (
        <Markdown copy={vocab('no-words')} className="muted" />
      ) : (
        <>
          <h3 className="vocab-count">
            {plural(mine.length, 'word')}
            {mine.length > 1 && `, ${vocab('soonest-first').text.trim()}`}
          </h3>
          <WordGrid testId="your-words">
            {mine.map((id) => (
              <WordTile key={id} word={wordById(id)!} level={levelOf(state, id)} due={whenDue(state, id, now)} />
            ))}
          </WordGrid>
        </>
      )}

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

const STEPS = ['watch', 'meet', 'practice'] as const;

/** The top of a lesson's page: which of its three parts this is. */
function LessonTop({ step }: { step: number }) {
  return (
    <div className="vocab-top">
      <ol className="vocab-steps" aria-label="Word lesson">
        {STEPS.map((s, i) => (
          <li key={s} className={i + 1 === step ? 'now' : i + 1 < step ? 'done' : ''} aria-current={i + 1 === step ? 'step' : undefined}>
            {vocab(`step-${s}`).text}
          </li>
        ))}
      </ol>
    </div>
  );
}

/** Back and on, at the foot of a lesson's page, where they stay as it scrolls. `hint`: why the way on is closed. */
function LessonNav({ onBack, onNext, next, hint }: { onBack: () => void; onNext: () => void; next: string; hint?: ReactNode }) {
  return (
    <div className="vocab-nav">
      {hint}
      <div className="vocab-nav-row">
        <button type="button" className="secondary" onClick={onBack}>
          Back
        </button>
        <button type="button" className="primary" onClick={onNext} disabled={!!hint}>
          {next}
        </button>
      </div>
    </div>
  );
}

const MUX_PLAYER = 'https://player.mux.com';

/**
 * Calls back when the video in Mux's hosted player ends. The player follows the
 * Player.js spec (github.com/embedly/player.js): it posts "ready", is asked for
 * the events to send, then posts those.
 */
function useVideoEnd(onEnd: () => void) {
  const frame = useRef<HTMLIFrameElement>(null);
  const ended = useRef(onEnd);
  useEffect(() => {
    ended.current = onEnd;
  });
  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      const player = frame.current?.contentWindow;
      if (!player || e.source !== player || e.origin !== MUX_PLAYER || typeof e.data !== 'string') return;
      if (e.data.includes('"event":"ready"')) player.postMessage(JSON.stringify({ context: 'player.js', version: '0.0.11', method: 'addEventListener', value: 'ended' }), MUX_PLAYER);
      if (e.data.includes('"event":"ended"')) ended.current();
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, []);
  return frame;
}

/**
 * Step 1: BibleProject's video, in Mux's hosted player with the playback ID
 * their own page uses. Their terms (bibleproject.com/terms) allow embedding it
 * free of charge, with a clear credit and link right beside it. They also ask
 * for a prominent note on anything made with AI from their materials, which this
 * page doesn't have: settle that before a lesson like this goes on the live site.
 */
function Watch({ watched, onWatched, onBack, onNext }: { watched: boolean; onWatched: () => void; onBack: () => void; onNext: () => void }) {
  const frame = useVideoEnd(onWatched);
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
      <iframe
        ref={frame}
        className="vocab-video"
        src={`${MUX_PLAYER}/${ELOHIM_VIDEO.playbackId}?${new URLSearchParams({ 'metadata-video-title': ELOHIM_VIDEO.title, 'video-title': ELOHIM_VIDEO.title })}`}
        title={`${ELOHIM_VIDEO.title}, a video by BibleProject`}
        allow="accelerometer; gyroscope; autoplay; encrypted-media; picture-in-picture; fullscreen"
        allowFullScreen
      />
      <Markdown copy={elohim('Video credit')} className="vocab-credit" />
      <details className="vocab-about">
        <summary>{vocab('about-video').text}</summary>
        <Markdown copy={elohim('Video description')} className="prose" />
      </details>
      <LessonNav onBack={onBack} onNext={onNext} next="Next: the word" hint={!watched && <Markdown copy={vocab('watch-first')} className="vocab-nav-hint" />} />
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
      <VocabCard word={ELOHIM} level={levelOf(state, ELOHIM.id)} due={when} brief />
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
      <h3>{vocab('cards-long').text}</h3>
      <div className="row vocab-level-picker">
        {LEVELS.map((l) => (
          <button key={l} type="button" aria-pressed={l === level} onClick={() => setLevel(l)}>
            {vocab(`level-${l}`).text}
          </button>
        ))}
      </div>
      <VocabCard word={ELOHIM} level={level} due={SAMPLE_DUE[level]} />
      <h3>{vocab('cards-flip').text}</h3>
      <VocabCard word={ELOHIM} level={level} due={SAMPLE_DUE[level]} flip />
      <h3>{vocab('cards-brief').text}</h3>
      <VocabCard word={ELOHIM} level={level} due={SAMPLE_DUE[level]} brief />
      <div className="row">
        <button type="button" className="secondary" onClick={onHome}>
          Your words
        </button>
      </div>
    </div>
  );
}
