// Home: the verse of the day and the words ready for review (while Vocab is in
// dev tools builds only, those builds), then the lesson to do next and the
// practice to come back to, so opening the app is one click from carrying on. The whole course is a click away, in Lessons.

import type { MouseEvent, ReactNode } from 'react';
import { ui } from '../copy/content';
import { Markdown } from '../copy/Markdown';
import type { Lesson, Section } from '../engine/lessons';
import type { LessonProgress, PracticeProgress } from '../engine/storage';
import { Link } from '../router/router';
import { LetterList } from './LessonScreen';

interface Props {
  sections: Section[];
  /** What to do next (nextLesson). A practice shows as the practice, with no lesson beside it. None once every lesson is finished. */
  next?: Lesson;
  /** The practice to show (nextPractice): none until one has been done, unless one is next. */
  practice?: Lesson;
  /** Finished lessons. */
  done: LessonProgress;
  /** Rounds done in lessons meant to be repeated. */
  rounds: PracticeProgress;
  /** The verse of the day's card, first (dev tools builds only, for now: src/vocab/VerseCard.tsx). */
  verse?: ReactNode;
  /** Vocab's words ready for review, after the verse (in the same builds only). */
  review?: ReactNode;
}

export function Home({ sections, next, practice, done, rounds, verse, review }: Props) {
  const started = Object.keys(done).length > 0;
  const roundsOf = (lesson: Lesson) => rounds[lesson.id]?.rounds ?? 0;
  return (
    <section className="home" data-testid="home">
      <h2 className="home-title">{started ? 'Pick up where you left off' : "Let's get started"}</h2>
      <div className="home-cards">
        {verse}
        {review}
        {!next && (
          <div className="home-card empty" data-testid="home-next">
            <span className="home-card-label">Next lesson</span>
            <Markdown copy={ui('home.all-done')} />
          </div>
        )}
        {next && next.kind !== 'words' && (
          <HomeCard label="Next lesson" lesson={next} sections={sections} status="" go="Start lesson" testId="home-next" />
        )}
        {practice && (
          <HomeCard
            label="Practice"
            lesson={practice}
            sections={sections}
            status={roundsStatus(practice, !!done[practice.id], roundsOf(practice))}
            go={roundsOf(practice) === 0 ? 'Start practice' : 'Practice'}
            testId="home-practice"
          />
        )}
      </div>
      <Link to={{ name: 'lessons' }} className="home-all">
        See all lessons →
      </Link>
    </section>
  );
}

/** A lesson as a card to open it, on Home and Practice. */
export function HomeCard({
  label,
  title,
  lesson,
  sections,
  status,
  go,
  testId,
  mark,
  children,
  onOpen,
}: {
  /** Over the card, like "Next lesson" or "Recommended". */
  label?: string;
  /** Instead of the lesson's own title. */
  title?: string;
  lesson: Lesson;
  sections: Section[];
  status: string;
  /** What the card's button says. */
  go: string;
  testId: string;
  /** A picture beside the card's heading, like Practice's target. */
  mark?: ReactNode;
  /** More about the lesson, under its status. */
  children?: ReactNode;
  /** What a plain click does, instead of opening the lesson. */
  onOpen?: () => void;
}) {
  const section = sectionOf(sections, lesson.id);
  const heading = (
    <>
      {label && <span className="home-card-label">{label}</span>}
      {section && (
        <span className="home-card-where">
          <span className="section-number">{section.number.includes('.') ? section.number : `Section ${section.number}`}</span>{' '}
          {section.title} · Lesson {lesson.number}
        </span>
      )}
      <span className="home-card-title">{title ?? lesson.title}</span>
    </>
  );
  return (
    <Link to={{ name: 'lesson', lessonId: lesson.id, page: 1 }} className="home-card" data-testid={testId} data-lesson={lesson.id} onClick={onOpen && instead(onOpen)}>
      {mark ? (
        <span className="home-card-head">
          <span className="home-card-heading">{heading}</span>
          {mark}
        </span>
      ) : (
        heading
      )}
      {lesson.preview.length > 0 && <LetterList items={lesson.preview} className="lesson-preview" />}
      {status && <span className="home-card-status">{status}</span>}
      {children}
      <span className="home-card-go">{go} →</span>
    </Link>
  );
}

/** A plain click on a link does this; one that opens it in a new tab still does that. */
const instead = (act: () => void) => (e: MouseEvent) => {
  if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  act();
};

/** A practice's rounds, as the course outline counts them. */
export function roundsStatus(lesson: Lesson, done: boolean, rounds: number): string {
  if (rounds === 0) return '';
  const plural = `${rounds} round${rounds === 1 ? '' : 's'}`;
  return done ? `Done · ${plural}` : `${rounds} of ${lesson.rounds?.toComplete} rounds done`;
}

/** The innermost section a lesson is in. */
function sectionOf(sections: Section[], lessonId: string): Section | undefined {
  for (const s of sections) {
    const inner = sectionOf(s.sections, lessonId);
    if (inner) return inner;
    if (s.lessons.some((l) => l.id === lessonId)) return s;
  }
  return undefined;
}
