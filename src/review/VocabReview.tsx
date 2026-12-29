// The lesson review for Vocab's word lessons (src/prototypes/vocab/): every
// screen of every word lesson at once, a row for each, as the course's lessons
// have in ReviewApp.tsx.
//
//   /review/vocab                    Every word lesson, a row of frames each (?wide for desktop width)
//   /review/vocab/:word/:stopId      One screen of one, as the Vocab tab shows it: what each frame loads
//
// Each frame is the real WordLessonScreen, opened at that screen with nothing
// learned, so it still works: click through to see what comes next. Nothing is
// saved.

import { useEffect, useState } from 'react';
import type { RenderWhatsNext } from '../components/WhatsNext';
import { dayKey, deriveStreak } from '../engine/streak';
import { vocabNext } from '../prototypes/vocab/next';
import { EMPTY, type VocabState } from '../prototypes/vocab/store';
import { WordLessonScreen, type LessonStep } from '../prototypes/vocab/Lesson';
import { LESSONS, lessonFor, type VocabQuestion, type WordLesson } from '../prototypes/vocab/words';
import '../prototypes/vocab/vocab.css';

export const VOCAB_REVIEW = '/review/vocab';

interface Stop {
  id: string;
  label: string;
  step: LessonStep;
  question?: number;
}

const QUESTION_NAMES: Record<VocabQuestion['kind'], string> = {
  meaning: 'what it means',
  listen: 'which one you hear',
  'true-false': 'true or false',
  verse: 'find it in the verse',
  read: 'read it',
};

/** A word lesson's screens, in the order it shows them. */
export function vocabStops(lesson: WordLesson): Stop[] {
  return [
    ...(lesson.video ? [{ id: 'watch', label: 'Video', step: '' as const }] : lesson.page ? [{ id: 'learn', label: 'Lesson page', step: '' as const }] : []),
    { id: 'card', label: 'Word card', step: 'card' },
    ...lesson.questions.map((q, i) => ({ id: `q${i + 1}`, label: `Question ${i + 1}: ${QUESTION_NAMES[q.kind]}`, step: 'practice' as const, question: i })),
    { id: 'done', label: 'End', step: 'done' },
  ];
}

/** /review/vocab and below. `rest`: the path after /review/vocab, split. `whatsNext`: What's next, for a lesson's end. */
export function VocabReview({ rest, whatsNext }: { rest: string[]; whatsNext: RenderWhatsNext }) {
  const [word, stopId] = rest;
  const lesson = word ? lessonFor(word) : undefined;
  const stop = lesson && vocabStops(lesson).find((s) => s.id === stopId);
  if (lesson && stop) return <Frame lesson={lesson} stop={stop} whatsNext={whatsNext} />;
  return <AllLessons />;
}

function AllLessons() {
  const wide = new URLSearchParams(window.location.search).has('wide');
  useEffect(() => {
    document.title = 'Review: word lessons';
  }, []);
  return (
    <div className={`review ${wide ? 'wide' : ''}`}>
      <header className="review-head">
        <a href="/review">All lessons</a>
        <span className="review-widths">
          <a href={VOCAB_REVIEW} aria-current={!wide}>
            Phone
          </a>
          <a href={`${VOCAB_REVIEW}?wide`} aria-current={wide}>
            Desktop
          </a>
        </span>
        <a href="/vocab">Open Vocab in the app</a>
      </header>
      <h1>Word lessons</h1>
      <p className="muted small">
        Every word lesson in Vocab, a row each, its screens left to right in lesson order. Each frame is the real lesson, opened at that screen, and
        still works: click through to see what comes next. A frame's title opens it on its own.
      </p>
      {LESSONS.map((lesson) => {
        const base = `${VOCAB_REVIEW}/${lesson.word.id}`;
        return (
          <section key={lesson.word.id} className="review-group review-vocab-lesson" id={lesson.word.id}>
            <h2>
              <a href={`/vocab/${lesson.word.id}`}>
                <span lang="he" dir="rtl" className="he">
                  {lesson.word.hebrew}
                </span>{' '}
                {lesson.word.translit}
              </a>
            </h2>
            <div className="review-frames">
              {vocabStops(lesson).map((stop) => (
                <figure key={stop.id}>
                  <figcaption>
                    <a href={`${base}/${stop.id}`} target="_blank" rel="noreferrer">
                      {stop.label}
                    </a>
                  </figcaption>
                  <iframe src={`${base}/${stop.id}`} title={`${lesson.word.translit}: ${stop.label}`} loading="lazy" />
                </figure>
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}

/** Where a word lesson's review starts, in a frame: its first screen. */
export function vocabFrame(id: string): string | undefined {
  const lesson = lessonFor(id);
  return lesson && `${VOCAB_REVIEW}/${id}/${vocabStops(lesson)[0].id}`;
}

/** /review/vocab/:word/:stopId: one screen, in the app's layout. Clicking on moves to the lesson's next screen, in this frame. */
function Frame({ lesson, stop, whatsNext }: { lesson: WordLesson; stop: Stop; whatsNext: RenderWhatsNext }) {
  const [streak] = useState(() => deriveStreak({}, dayKey(Date.now())));
  const [state, setState] = useState<VocabState>(EMPTY);
  const [watched, setWatched] = useState(false);
  const base = `${VOCAB_REVIEW}/${lesson.word.id}`;
  const stops = vocabStops(lesson);
  const onStep = (step: LessonStep) => {
    // '' is the lesson's first screen, which for a lesson with no video or page is its card.
    const to = stops.find((s) => s.step === step) ?? stops[0];
    window.location.href = `${base}/${to.id}`;
  };
  return (
    <div className="app review-frame">
      <header className="top">
        <span className="brand">
          <span lang="he" dir="rtl" className="he">
            עִבְרִית
          </span>
        </span>
      </header>
      <main>
        <WordLessonScreen
          lesson={lesson}
          step={stop.step}
          question={stop.question}
          state={state}
          setState={setState}
          reading={null}
          autoPlay={false}
          onStep={onStep}
          watched={watched}
          onWatched={() => setWatched(true)}
          onHome={() => (window.location.href = `${base}/${stops[0].id}`)}
          onFinish={() => {}}
          streak={streak}
          streakUp={null}
          whatsNext={(end) => whatsNext({ vocab: vocabNext(state, {}), ...end })}
        />
      </main>
    </div>
  );
}
