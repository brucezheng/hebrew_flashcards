// A prototype of vocab: a word lesson (a video, the word's card, a few
// questions), then a review that brings the word back later. Dev tools only
// (`npm run dev` and the PR previews): main.tsx only loads this in those
// builds, so the live site doesn't have it, and nothing in the app links to it
// but a dev chip on Home.
//
//   /prototype/vocab                   The learner's words, and what's up for review
//   /prototype/vocab/verse             The verse of the day, day one: listen, then a word from it
//   /prototype/vocab/elohim            The lesson: the video
//   /prototype/vocab/elohim/card       The word's card
//   /prototype/vocab/elohim/practice   The questions
//   /prototype/vocab/elohim/done       The end
//   /prototype/vocab/review            The review
//   /prototype/vocab/practice          The same, for words that aren't due: changes nothing
//
// Its words are saved apart from the learner's real progress (store.ts), which
// it never writes to.

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react';
import { speaker } from '../../audio/speaker';
import { Confetti } from '../../components/Confetti';
import { He, PlayButton } from '../../components/Hebrew';
import { CopyEditToggle } from '../../copy/editor';
import { Markdown, RichText } from '../../copy/Markdown';
import { shuffle } from '../../engine/srs';
import { loadState } from '../../engine/storage';
import { protoCopy } from './copy';
import { Questions } from './Practice';
import { Review } from './Review';
import { VerseOfTheDay } from './VerseOfTheDay';
import { DAY_ONE, dayVerse } from './verseOfTheDay';
import { dueWords, EMPTY, learn, needsTranslit, parseVocab, reviewed, STAGES, STORE_KEY, whenDue, type Stage, type VocabState } from './store';
import { GlossedVerse, TranslitLine, TranslitShown, useTranslitShown } from './translit';
import { ELOHIM, ELOHIM_QUESTIONS, ELOHIM_VIDEO, SAMPLE_WORDS, verseText, wordById } from './words';
import './vocab.css';

const BASE = '/prototype/vocab';
const vocab = (key: string) => protoCopy('vocab', key);
const elohim = (key: string | null) => protoCopy('elohim', key);
const verse = (key: string) => protoCopy('verse', key);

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
  let shown: ReactNode;
  if (screen === 'verse') shown = <VerseOfTheDay day={DAY_ONE} learned={!!state.words[DAY_ONE.word]} onLearn={() => go(`${BASE}/${DAY_ONE.word}`)} onHome={home} />;
  else if (screen === 'elohim') shown = <Watch watched={watched || !!state.words[ELOHIM.id]} onWatched={() => setWatched(true)} onBack={home} onNext={() => go(`${lesson}/card`)} />;
  else if (screen === 'elohim/card') shown = <WordCard autoPlay={settings.autoPlay} onBack={() => go(lesson)} onNext={() => go(`${lesson}/practice`)} />;
  else if (screen === 'elohim/practice')
    shown = (
      <Questions
        label="Elohim · practice"
        questions={ELOHIM_QUESTIONS}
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
        key="review"
        state={state}
        queue={dueWords(state, Date.now())}
        autoPlay={settings.autoPlay}
        onReviewed={(id, missed) => setState((s) => reviewed(s, id, missed, Date.now()))}
        onHome={home}
      />
    );
  else if (screen === 'practice')
    shown = <Review key="practice" practice state={state} queue={shuffle(Object.keys(state.words).filter(wordById))} autoPlay={settings.autoPlay} onReviewed={() => {}} onHome={home} />;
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
const SCREENS = new Set(['verse', 'elohim', 'elohim/card', 'elohim/practice', 'elohim/done', 'review', 'practice']);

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
  return (
    <div className="home" data-testid="vocab-home">
      <h2 className="home-title">{vocab('title').text}</h2>
      <Markdown copy={vocab('lede')} className="prose" />
      <VocabLink to={`${BASE}/verse`} go={go} className="home-card votd-home-card">
        <span className="home-card-label">Verse of the day · Day 1</span>
        <span className="home-card-title">{dayVerse(DAY_ONE).line.ref}</span>
        <Markdown copy={verse('home')} className="home-card-status" />
        <span className="home-card-go">Listen</span>
      </VocabLink>
      <div className="home-cards">
        <VocabLink to={`${BASE}/${ELOHIM.id}`} go={go} className="home-card">
          <span className="home-card-label">Word lesson</span>
          <span className="home-card-title">
            <He>{ELOHIM.hebrew}</He> {translit && <span className="vocab-tile-translit">{ELOHIM.translit}</span>}
          </span>
          <span className="home-card-status">Video, word card, a few questions</span>
          <span className="home-card-go">{learned ? 'Do it again' : 'Start'}</span>
        </VocabLink>
        {due.length > 0 ? (
          <VocabLink to={`${BASE}/review`} go={go} className="home-card">
            <span className="home-card-label">Review</span>
            <span className="home-card-title" data-testid="due">
              {plural(due.length, 'word')} ready
            </span>
            <span className="home-card-status">{vocab('review-ready').text}</span>
            <span className="home-card-go">Review</span>
          </VocabLink>
        ) : (
          <div className="home-card empty">
            <span className="home-card-label">Review</span>
            <Markdown copy={vocab(mine.length > 0 ? 'review-none' : 'review-empty')} />
            {mine.length > 0 && (
              <button type="button" className="secondary" onClick={() => go(`${BASE}/practice`)}>
                Practice anyway
              </button>
            )}
          </div>
        )}
      </div>

      <h3 className="practice-others">{vocab('your-words').text}</h3>
      {mine.length === 0 ? (
        <Markdown copy={vocab('no-words')} className="muted" />
      ) : (
        <ul className="vocab-words" data-testid="your-words">
          {mine.map((id) => {
            const w = wordById(id)!;
            return (
              <li key={id}>
                <He className="vocab-words-he">{w.hebrew}</He>
                <span className="vocab-words-text">
                  <strong>{w.meaning}</strong>
                  {translit && <span className="translit">{w.translit}</span>}
                </span>
                <PlayButton text={w.hebrew} label={`Say ${w.translit}`} />
              </li>
            );
          })}
        </ul>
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

const Kicker = ({ step }: { step: number }) => <p className="lesson-kicker">Word lesson · Step {step} of 3</p>;

function LessonNav({ onBack, onNext, next, wait = false }: { onBack: () => void; onNext: () => void; next: string; wait?: boolean }) {
  return (
    <div className="row lesson-nav">
      <button type="button" className="secondary" onClick={onBack}>
        Back
      </button>
      <button type="button" className="primary" onClick={onNext} disabled={wait}>
        {next}
      </button>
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
    <div className="lesson" data-testid="vocab-watch">
      <Kicker step={1} />
      <h2>
        <He>{ELOHIM.hebrew}</He> Elohim
      </h2>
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
      <h3>About this video</h3>
      <Markdown copy={elohim('Video description')} className="prose" />
      {!watched && <Markdown copy={vocab('watch-first')} className="small muted vocab-watch-first" />}
      <LessonNav onBack={onBack} onNext={onNext} next="Next: the word" wait={!watched} />
    </div>
  );
}

/** Step 2: the word itself, and where it turns up. */
function WordCard({ autoPlay, onBack, onNext }: { autoPlay: boolean; onBack: () => void; onNext: () => void }) {
  useEffect(() => {
    if (autoPlay) speaker.speak(ELOHIM.hebrew);
  }, [autoPlay]);
  return (
    <div className="lesson" data-testid="vocab-card">
      <Kicker step={2} />
      <div className="card vocab-card">
        <div className="card-front">
          <He className="vocab-card-he">{ELOHIM.hebrew}</He>
          <PlayButton text={ELOHIM.hebrew} />
        </div>
        <TranslitLine text={ELOHIM.translit} />
        <p className="vocab-card-meaning">{ELOHIM.meaning}</p>
        {ELOHIM.also && <p className="muted vocab-card-also">also {ELOHIM.also}</p>}
        <p className="vocab-facts">
          <span className="tag">noun</span>
          <span className="tag">about 2,600 times in the Hebrew Bible</span>
        </p>
        <div className="card-back">
          <p className="vocab-verse-ref">
            {ELOHIM.verse.reference} <PlayButton text={verseText(ELOHIM.verse)} label={`Play ${ELOHIM.verse.reference}`} />
          </p>
          <GlossedVerse verse={ELOHIM.verse} mark={ELOHIM.hebrew} />
          <RichText text={`"${ELOHIM.verse.english}"`} className="vocab-verse-english" />
          <Markdown copy={elohim('Card note')} className="note" />
        </div>
      </div>
      <LessonNav onBack={onBack} onNext={onNext} next="Next: practice" />
    </div>
  );
}

function Done({ state, onAgain, onHome }: { state: VocabState; onAgain: () => void; onHome: () => void }) {
  return (
    <div className="session-done" data-testid="vocab-done">
      <Confetti variant="fall" />
      <h2>Word learned</h2>
      <div className="vocab-done-word">
        <He>{ELOHIM.hebrew}</He>
        <PlayButton text={ELOHIM.hebrew} />
      </div>
      <TranslitLine text={ELOHIM.translit} />
      <Markdown copy={elohim('Complete')} className="prose lesson-complete-text" />
      {state.words[ELOHIM.id] && <p className="muted">Next review: {whenDue(state, ELOHIM.id, Date.now())}</p>}
      <div className="row">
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
