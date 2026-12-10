// Home: the lesson to do next and the practice to come back to, so opening the
// app is one click from carrying on. The whole course is a click away, in Lessons.

import { ui } from '../copy/content';
import { Markdown } from '../copy/Markdown';
import type { Lesson, Section } from '../engine/lessons';
import type { LessonProgress, PracticeProgress } from '../engine/storage';
import { Link } from '../router/router';
import { LetterList } from './LessonScreen';

interface Props {
  sections: Section[];
  /** The lesson to do next (nextLesson); none once every lesson is finished. */
  next?: Lesson;
  /** The practice to come back to (nextPractice); none before the learner reaches one. */
  practice?: Lesson;
  /** Finished lessons. */
  done: LessonProgress;
  /** Rounds done in lessons meant to be repeated. */
  rounds: PracticeProgress;
}

export function Home({ sections, next, practice, done, rounds }: Props) {
  const started = Object.keys(done).length > 0;
  return (
    <section className="home" data-testid="home">
      <h2 className="home-title">{started ? 'Pick up where you left off' : "Let's get started"}</h2>
      <div className="home-cards">
        {next ? (
          <HomeCard
            label="Next lesson"
            lesson={next}
            sections={sections}
            status={roundsStatus(next, !!done[next.id], rounds[next.id]?.rounds ?? 0)}
            go={(rounds[next.id]?.rounds ?? 0) > 0 ? 'Keep going' : 'Start lesson'}
            testId="home-next"
          />
        ) : (
          <div className="home-card empty" data-testid="home-next">
            <span className="home-card-label">Next lesson</span>
            <Markdown copy={ui('home.all-done')} />
          </div>
        )}
        {practice ? (
          <HomeCard
            label="Practice"
            lesson={practice}
            sections={sections}
            status={roundsStatus(practice, !!done[practice.id], rounds[practice.id]?.rounds ?? 0)}
            go="Practice"
            testId="home-practice"
          />
        ) : (
          <div className="home-card empty" data-testid="home-practice">
            <span className="home-card-label">Practice</span>
            <Markdown copy={ui('home.practice-later')} />
          </div>
        )}
      </div>
      <Link to={{ name: 'lessons' }} className="home-all">
        See all lessons →
      </Link>
    </section>
  );
}

function HomeCard({
  label,
  lesson,
  sections,
  status,
  go,
  testId,
}: {
  label: string;
  lesson: Lesson;
  sections: Section[];
  status: string;
  /** What the card's button says. */
  go: string;
  testId: string;
}) {
  const section = sectionOf(sections, lesson.id);
  return (
    <Link to={{ name: 'lesson', lessonId: lesson.id, page: 1 }} className="home-card" data-testid={testId} data-lesson={lesson.id}>
      <span className="home-card-label">{label}</span>
      {section && (
        <span className="home-card-where">
          <span className="section-number">{section.number.includes('.') ? section.number : `Section ${section.number}`}</span>{' '}
          {section.title} · Lesson {lesson.number}
        </span>
      )}
      <span className="home-card-title">{lesson.title}</span>
      {lesson.preview.length > 0 && <LetterList items={lesson.preview} className="lesson-preview" />}
      {status && <span className="home-card-status">{status}</span>}
      <span className="home-card-go">{go} →</span>
    </Link>
  );
}

/** A practice's rounds, as the course outline counts them; nothing for other lessons. */
function roundsStatus(lesson: Lesson, done: boolean, rounds: number): string {
  if (lesson.kind !== 'words' || rounds === 0) return '';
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
