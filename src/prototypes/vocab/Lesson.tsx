// A word lesson's screens (WordLesson in words.ts): BibleProject's video, if
// there's one on the word, or a page that teaches it (`page`), then the word's
// card, then a few questions, then the end. A lesson with neither starts at its
// card, with its intro over it, if it has one: most don't, as the card says it
// all. Each lesson's copy is src/content/prototypes/<word id>.md.

import { useEffect, useState, type ReactNode } from 'react';
import { speaker } from '../../audio/speaker';
import { Confetti } from '../../components/Confetti';
import { He } from '../../components/Hebrew';
import { LessonFooter, LessonProgress } from '../../components/LessonProgress';
import { Markdown } from '../../copy/Markdown';
import { protoCopy, protoCopyIf } from './copy';
import { Questions } from './Practice';
import { learn, levelOf, whenDue, type Reading, type VocabState } from './store';
import { Glossed, joinedRuns, NO_ENGLISH, SayPill } from './translit';
import { Video } from './Video';
import { CheckIcon, VocabCard } from './VocabCard';
import { MAQAF } from '../../engine/phraseReading';
import type { PagePhrase, WordLesson } from './words';

const vocab = (key: string) => protoCopy('vocab', key);

/** A lesson's screens, by their address after the word's: '' is its first. */
export const LESSON_STEPS = ['', 'card', 'practice', 'done'] as const;
export type LessonStep = (typeof LESSON_STEPS)[number];

/** A lesson's parts, as its progress bar names them. */
type Part = 'watch' | 'learn' | 'meet' | 'practice';
const partsOf = (lesson: WordLesson): Part[] => [...(lesson.video ? (['watch'] as const) : lesson.page ? (['learn'] as const) : []), 'meet', 'practice'];

interface Props {
  lesson: WordLesson;
  step: LessonStep;
  state: VocabState;
  setState: (update: (s: VocabState) => VocabState) => void;
  /** The reading question the learner is ready for, if any (readingFor in store.ts). */
  reading: Reading | null;
  autoPlay: boolean;
  /** Goes to another of the lesson's screens. */
  onStep: (step: LessonStep) => void;
  onHome: () => void;
}

export function WordLessonScreen({ lesson, step, state, setState, reading, autoPlay, onStep, onHome }: Props) {
  const { word } = lesson;
  // Doing the lesson again, or coming back to the video, doesn't mean watching it all again.
  const [watched, setWatched] = useState(false);
  /** The video can't be played here, so it can't be what the way on waits for. */
  const [unplayable, setUnplayable] = useState(false);
  const learned = !!state.words[word.id];
  const due = learned ? whenDue(state, word.id, Date.now()) : undefined;
  const copy = (section: string | null) => protoCopy(word.id, section);

  if (step === '' && lesson.video)
    return (
      <div className="lesson vocab-lesson" data-testid="vocab-watch" data-word={word.id}>
        <LessonTop lesson={lesson} part="watch" />
        <div className="vocab-lesson-hero">
          <h2>
            <He>{word.hebrew}</He>
          </h2>
          <SayPill word={word} />
        </div>
        <Intro word={word.id} />
        <Video video={lesson.video} credit={copy('Video credit')} about={copy('Video about')} description={copy('Video description')} onEnd={() => setWatched(true)} onUnplayable={() => setUnplayable(true)} />
        <LessonNav onBack={onHome} onNext={() => onStep('card')} next="Next: the word" hint={!watched && !learned && !unplayable && <Markdown copy={vocab('watch-first')} className="vocab-foot-hint" />} />
      </div>
    );
  if (step === '' && lesson.page)
    return (
      <div className="lesson vocab-lesson vocab-page" data-testid="vocab-page" data-word={word.id}>
        <LessonTop lesson={lesson} part="learn" />
        <div className="vocab-lesson-hero">
          <h2>
            <He>{word.hebrew}</He>
          </h2>
          <SayPill word={word} />
        </div>
        <Intro word={word.id} />
        {lesson.page.map((block, i) => ('copy' in block ? <Markdown key={i} copy={copy(block.copy)} className="prose" /> : <PhraseFigure key={i} phrase={block.phrase} />))}
        <LessonNav onBack={onHome} onNext={() => onStep('card')} next="Next: the word" />
      </div>
    );
  if (step === '' || step === 'card')
    return (
      <MeetWord key={word.id} lesson={lesson} level={levelOf(state, word.id)} due={due} autoPlay={autoPlay} onBack={lesson.video || lesson.page ? () => onStep('') : onHome} onNext={() => onStep('practice')} />
    );
  if (step === 'practice')
    return (
      <Questions
        // Another stage in the controls starts it over, with that stage's questions.
        key={`practice ${word.id} ${reading}`}
        label={`${word.translit} · practice`}
        // Reading it comes first, as in a review: the answers after it say how it sounds.
        questions={reading ? [{ kind: 'read', word: word.id, how: reading }, ...lesson.questions] : lesson.questions}
        autoPlay={autoPlay}
        onDone={() => {
          setState((s) => learn(s, [word.id], Date.now()));
          onStep('done');
        }}
      />
    );
  return <Done lesson={lesson} state={state} onAgain={() => onStep('')} onHome={onHome} />;
}

/** The top of a lesson's page: a segment for each of its parts, and which one this is (as a lesson's pages have in the app). */
function LessonTop({ lesson, part }: { lesson: WordLesson; part: Part }) {
  const parts = partsOf(lesson);
  const at = parts.indexOf(part) + 1;
  return <LessonProgress at={at} parts={parts.length} name={vocab(`step-${part}`).text.trim()} count={`part ${at} of ${parts.length}`} lesson={vocab('lesson-name').text.trim()} />;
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

/** The word itself, and where it turns up. Without a video before it, the lesson's intro is over it. */
function MeetWord({ lesson, level, due, autoPlay, onBack, onNext }: { lesson: WordLesson; level: ReturnType<typeof levelOf>; due?: string; autoPlay: boolean; onBack: () => void; onNext: () => void }) {
  const { word } = lesson;
  useEffect(() => {
    if (autoPlay) speaker.speak(word.hebrew);
  }, [autoPlay, word]);
  return (
    <div className="lesson vocab-lesson" data-testid="vocab-card" data-word={word.id}>
      <LessonTop lesson={lesson} part="meet" />
      {!lesson.video && !lesson.page && <Intro word={word.id} />}
      <VocabCard word={word} level={level} due={due} />
      <LessonNav onBack={onBack} onNext={onNext} next="Next: practice" />
    </div>
  );
}

/** A few words about the word before the lesson starts, for a lesson whose copy has something worth saying there (its intro). */
function Intro({ word }: { word: string }) {
  const intro = protoCopy(word, null);
  return intro.text ? <Markdown copy={intro} className="prose" /> : null;
}

/**
 * A few words of a verse on a lesson page: each with how it sounds and what it
 * means, the lesson's word in blue and what it points to highlighted, then the
 * English, with what it points to highlighted there too.
 */
function PhraseFigure({ phrase }: { phrase: PagePhrase }) {
  const { words, marks, points } = phrase;
  return (
    <figure className="vocab-phrase">
      <p className="vocab-verse" dir="rtl">
        {joinedRuns(words).map((run) => (
          <span key={run[0]} className="vocab-verse-run">
            {run.map((i) => (
              <Glossed key={i} hebrew={words[i].joined ? words[i].hebrew + MAQAF : words[i].hebrew} translit={words[i].translit} gloss={words[i].meaning || NO_ENGLISH} mark={marks.includes(i)} point={points.includes(i)} />
            ))}
          </span>
        ))}
      </p>
      <figcaption>
        <span className="vocab-phrase-english">
          "
          {phrase.english.split(/(\[[^\]]*\])/).map((piece, i) => (piece.startsWith('[') ? <strong key={i}>{piece.slice(1, -1)}</strong> : piece))}"
        </span>
        <span className="vocab-phrase-ref">{phrase.reference}</span>
      </figcaption>
    </figure>
  );
}

/** The gaps between a word's reviews, each wider than the last: how far apart, not how many days. */
const PATH = [1, 2, 3, 5];

function Done({ lesson, state, onAgain, onHome }: { lesson: WordLesson; state: VocabState; onAgain: () => void; onHome: () => void }) {
  const { word } = lesson;
  const when = state.words[word.id] ? whenDue(state, word.id, Date.now()) : undefined;
  return (
    <div className="session-done vocab-done" data-testid="vocab-done" data-word={word.id}>
      <Confetti variant="fall" />
      <span className="vocab-done-check" aria-hidden="true">
        <CheckIcon />
      </span>
      <h2>Word learned</h2>
      <VocabCard word={word} level={levelOf(state, word.id)} due={when} size="brief" />
      <Markdown copy={protoCopyIf(word.id, 'Complete') ?? vocab('lesson-complete')} className="prose vocab-done-text" />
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
