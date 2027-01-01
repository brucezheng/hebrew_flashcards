// The lesson review: every screen of a lesson at once, for checking a lesson
// while writing it. Dev tools only (`npm run dev` and the PR previews):
// main.tsx only loads this in those builds, so the live site doesn't have it.
//
//   /review                     Every lesson, to pick one
//   /review/:lessonId           Every screen of that lesson, each in a frame (?wide for desktop width)
//   /review/:lessonId/:stopId   One screen, as the app shows it: what each frame loads
//   /review/vocab               Every Vocab word lesson's screens (VocabReview.tsx)
//
// Each frame is the real LessonScreen, opened at its stop (see reviewStops in
// src/engine/review.ts), so it shows what the lesson shows and stays clickable.
// Frames keep each screen's keys, scroll and audio to itself. Nothing is saved:
// the frames start with no progress and record nothing.

import { useEffect, useMemo, type ReactNode } from 'react';
import { LessonScreen } from '../components/LessonScreen';
import { WhatsNext, type RenderWhatsNext } from '../components/WhatsNext';
import { courseLetters, vowels } from '../data/alphabet';
import { LOOK_ALIKES, course } from '../data/course';
import { buildCourse, lessonsIn, type Lesson, type Section } from '../engine/lessons';
import { reviewStops } from '../engine/review';
import { whatsNext } from '../engine/whatsNext';
import { dayCounts } from '../engine/sessions';
import { dayKey, deriveStreak } from '../engine/streak';
import { RouterProvider, type Router } from '../router/router';
import { routePath, type Route } from '../router/routes';
import { VOCAB_REVIEW, VocabReview, vocabFrame } from './VocabReview';
import './review.css';

const sections = buildCourse(course, courseLetters, vowels);
const lessons = lessonsIn(sections);

const noop = () => {};

/** What's next in a word lesson's frames: as for someone who has just started the course. */
const vocabWhatsNext: RenderWhatsNext = ({ vocab, ...end }) => (
  <WhatsNext {...end} now items={whatsNext({ all: lessons, completed: {}, rounds: () => 0, lockOf: () => undefined, just: end.just, vocab })} sections={sections} done={{}} rounds={{}} />
);

// In a frame, a screen that focuses its answer box would scroll the review page
// over to that frame (the browser brings focus into view, frames and all). Focus
// in a frame never scrolls, so the review stays put while frames load.
// And a link out of the review opens in the review's window, not inside the frame.
if (window.self !== window.top) {
  document.head.append(Object.assign(document.createElement('base'), { target: '_top' }));
  const focus = HTMLElement.prototype.focus;
  HTMLElement.prototype.focus = function (options) {
    focus.call(this, { ...options, preventScroll: true });
  };
}

/** Where a link in a frame's screen goes: to that lesson's own frames, if it has them, rather than the real app and its saved progress. */
function openInReview(to: Route) {
  const frame = to.name === 'lesson' ? lessonFrame(to.lessonId) : to.name === 'vocab' ? vocabFrame(to.screen) : undefined;
  if (frame) window.location.href = frame;
  else (window.top ?? window).location.href = routePath(to);
}
const router: Router = { route: { name: 'home' }, state: {}, savedScroll: undefined, navigate: openInReview, up: (to) => to && openInReview(to) };
const lessonFrame = (id: string) => `/review/${encodeURIComponent(id)}/intro`;
const InReview = ({ children }: { children: ReactNode }) => <RouterProvider router={router}>{children}</RouterProvider>;

export default function ReviewApp() {
  const [, , lessonId, stopId, ...rest] = window.location.pathname.split('/').map(decodeURIComponent);
  if (lessonId === 'vocab')
    return (
      <InReview>
        <VocabReview rest={[stopId, ...rest].filter(Boolean)} whatsNext={vocabWhatsNext} />
      </InReview>
    );
  const index = lessons.findIndex((l) => l.id === lessonId);
  if (index < 0) return <LessonList />;
  const lesson = lessons[index];
  if (stopId === undefined) return <LessonReview lesson={lesson} />;
  const stop = reviewStops(lesson).find((s) => s.id === stopId);
  if (!stop) return <LessonReview lesson={lesson} />;
  return (
    <InReview>
      <Frame lesson={lesson} next={lessons[index + 1]} at={stop.at} />
    </InReview>
  );
}

/** /review: every lesson, by section. */
function LessonList() {
  const list = (section: Section): React.ReactNode => (
    <li key={section.id}>
      <strong>
        {section.number} {section.title}
      </strong>
      <ul>
        {section.lessons.map((l) => (
          <li key={l.id}>
            <a href={`/review/${encodeURIComponent(l.id)}`}>{l.title}</a> <span className="muted small">{l.id}</span>
          </li>
        ))}
        {section.sections.map(list)}
      </ul>
    </li>
  );
  return (
    <div className="review">
      <h1>Lesson review</h1>
      <p className="muted">Every screen of a lesson at once. Pick a lesson:</p>
      <ul className="review-list">
        {sections.map(list)}
        <li>
          <strong>
            <a href={VOCAB_REVIEW}>Vocab: every word lesson</a>
          </strong>
        </li>
      </ul>
    </div>
  );
}

/** /review/:lessonId: every stop in the lesson, in one row, under the page or letter it's on. */
function LessonReview({ lesson }: { lesson: Lesson }) {
  const wide = new URLSearchParams(window.location.search).has('wide');
  const stops = useMemo(() => reviewStops(lesson), [lesson]);
  const rows = useMemo(() => {
    const byGroup = new Map<string, typeof stops>();
    for (const stop of stops) byGroup.set(stop.group, [...(byGroup.get(stop.group) ?? []), stop]);
    return [...byGroup];
  }, [stops]);
  const base = `/review/${encodeURIComponent(lesson.id)}`;
  useEffect(() => {
    document.title = `Review: ${lesson.title}`;
  }, [lesson]);
  return (
    <div className={`review ${wide ? 'wide' : ''}`}>
      <header className="review-head">
        <a href="/review">All lessons</a>
        <select
          value={lesson.id}
          aria-label="Lesson"
          onChange={(e) => (window.location.href = `/review/${encodeURIComponent(e.target.value)}${window.location.search}`)}
        >
          {lessons.map((l) => (
            <option key={l.id} value={l.id}>
              {l.sectionTitle} · {l.number}. {l.title}
            </option>
          ))}
        </select>
        <span className="review-widths">
          <a href={base} aria-current={!wide}>
            Phone
          </a>
          <a href={`${base}?wide`} aria-current={wide}>
            Desktop
          </a>
        </span>
        <a href={`/lessons/${encodeURIComponent(lesson.id)}`}>Open in the app</a>
      </header>
      <h1>{lesson.title}</h1>
      <p className="muted small">
        {stops.length} screens, left to right in lesson order. Each frame is the real lesson, opened at that screen, and still works: click
        through to see what comes next. A frame's title opens it on its own.
      </p>
      <div className="review-strip">
        {rows.map(([group, row]) => (
          <section key={group} className="review-group">
          <h2>{group}</h2>
          <div className="review-frames">
            {row.map((stop) => (
              <figure key={stop.id}>
                <figcaption>
                  <a href={`${base}/${stop.id}`} target="_blank" rel="noreferrer">
                    {stop.label}
                  </a>
                </figcaption>
                <iframe src={`${base}/${stop.id}`} title={stop.label} loading="lazy" />
              </figure>
            ))}
          </div>
          </section>
        ))}
      </div>
    </div>
  );
}

/** /review/:lessonId/:stopId: one screen, in the app's layout. */
function Frame({ lesson, next, at }: { lesson: Lesson; next?: Lesson; at: Parameters<typeof LessonScreen>[0]['review'] }) {
  const streak = useMemo(() => deriveStreak(dayCounts({}), dayKey(Date.now())), []);
  /** Every lesson up to this one, and this one unless it's a practice, which takes rounds. */
  const before = Object.fromEntries(lessons.slice(0, lessons.indexOf(lesson) + (lesson.kind === 'words' ? 0 : 1)).map((l) => [l.id, { completedAt: 0 }]));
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
        <LessonScreen
          lesson={lesson}
          next={next}
          lookAlikes={LOOK_ALIKES}
          autoPlay={false}
          onComplete={noop}
          completed={false}
          onRound={noop}
          onPractice={() => ({ event: null, before: streak })}
          streak={streak}
          onOpen={(id) => (window.location.href = lessonFrame(id))}
          onExit={() => (window.location.href = lessonFrame(lesson.id))}
          page={1}
          onPage={noop}
          review={at}
          // As for someone who has just got here in order, with nothing to do in Vocab.
          whatsNext={(end) => (
            <WhatsNext {...end} now items={whatsNext({ all: lessons, completed: before, rounds: () => 0, lockOf: () => undefined, just: end.just, practiced: true })} sections={sections} done={before} rounds={{}} />
          )}
        />
      </main>
    </div>
  );
}
