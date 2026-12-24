// The lesson review: every screen of a lesson at once, for checking a lesson
// while writing it. Dev tools only (`npm run dev` and the PR previews):
// main.tsx only loads this in those builds, so the live site doesn't have it.
//
//   /review                     Every lesson, to pick one
//   /review/:lessonId           Every screen of that lesson, each in a frame (?wide for desktop width)
//   /review/:lessonId/:stopId   One screen, as the app shows it: what each frame loads
//
// Each frame is the real LessonScreen, opened at its stop (see reviewStops in
// src/engine/review.ts), so it shows what the lesson shows and stays clickable.
// Frames keep each screen's keys, scroll and audio to itself. Nothing is saved:
// the frames start with no progress and record nothing.

import { useEffect, useMemo, useRef, useState } from 'react';
import { LessonScreen } from '../components/LessonScreen';
import { courseLetters, vowels } from '../data/alphabet';
import { LOOK_ALIKES, course } from '../data/course';
import { buildCourse, lessonsIn, type Lesson, type Section } from '../engine/lessons';
import { reviewStops } from '../engine/review';
import { dayCounts } from '../engine/sessions';
import { dayKey, deriveStreak } from '../engine/streak';
import './review.css';

const sections = buildCourse(course, courseLetters, vowels);
const lessons = lessonsIn(sections);

const noop = () => {};

// In a frame, a screen that focuses its answer box would scroll the review page
// over to that frame (the browser brings focus into view, frames and all). Focus
// in a frame never scrolls, so the review stays put while frames load.
if (window.self !== window.top) {
  const focus = HTMLElement.prototype.focus;
  HTMLElement.prototype.focus = function (options) {
    focus.call(this, { ...options, preventScroll: true });
  };
}

export default function ReviewApp() {
  const [, , lessonId, stopId] = window.location.pathname.split('/').map(decodeURIComponent);
  const index = lessons.findIndex((l) => l.id === lessonId);
  if (index < 0) return <LessonList />;
  const lesson = lessons[index];
  if (stopId === undefined) return <LessonReview lesson={lesson} />;
  const stop = reviewStops(lesson).find((s) => s.id === stopId);
  if (!stop) return <LessonReview lesson={lesson} />;
  return <Frame lesson={lesson} next={lessons[index + 1]} at={stop.at} />;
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
      <ul className="review-list">{sections.map(list)}</ul>
    </div>
  );
}

/** /review/:lessonId: every stop in the lesson, a row per page or letter. */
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
        {stops.length} screens. Each frame is the real lesson, opened at that screen, and still works: click through to see what comes next. A
        frame's title opens it on its own.
      </p>
      <div className="review-rows">
      {rows.map(([group, row]) => (
        <section key={group} className="review-row">
          <h2>{group}</h2>
          <div className="review-frames">
            {row.map((stop) => (
              <figure key={stop.id}>
                <figcaption>
                  <a href={`${base}/${stop.id}`} target="_blank" rel="noreferrer">
                    {stop.label}
                  </a>
                </figcaption>
                <AutoHeightFrame src={`${base}/${stop.id}`} title={stop.label} />
              </figure>
            ))}
          </div>
        </section>
      ))}
      </div>
    </div>
  );
}

/** A frame as tall as the screen in it, so nothing scrolls inside it. */
function AutoHeightFrame({ src, title }: { src: string; title: string }) {
  const ref = useRef<HTMLIFrameElement>(null);
  const [height, setHeight] = useState(600);
  // The screen loads after the frame does, so watch the body, which grows when it arrives.
  const watch = () => {
    const doc = ref.current?.contentDocument;
    if (!doc) return;
    const fit = () => setHeight(Math.ceil((doc.querySelector('.review-frame') ?? doc.body).getBoundingClientRect().height) + 8);
    fit();
    new ResizeObserver(fit).observe(doc.body);
  };
  return <iframe ref={ref} src={src} title={title} loading="lazy" style={{ height }} onLoad={watch} />;
}

/** /review/:lessonId/:stopId: one screen, in the app's layout. */
function Frame({ lesson, next, at }: { lesson: Lesson; next?: Lesson; at: Parameters<typeof LessonScreen>[0]['review'] }) {
  const streak = useMemo(() => deriveStreak(dayCounts({}), dayKey(Date.now())), []);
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
          onOpen={noop}
          onExit={noop}
          page={1}
          onPage={noop}
          review={at}
        />
      </main>
    </div>
  );
}
