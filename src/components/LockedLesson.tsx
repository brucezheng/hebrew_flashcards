import { Markdown } from '../copy/Markdown';
import { ui } from '../copy/content';
import { lessonParts, type Lesson } from '../engine/lessons';
import { LessonProgress } from './LessonProgress';

/**
 * A lesson that opens once another is complete. Its first page shows blurred
 * behind a card that says what to finish first, with a way there.
 */
export function LockedLesson({
  lesson,
  required,
  rounds,
  onOpen,
}: {
  lesson: Lesson;
  /** The lesson to complete first. */
  required: Lesson;
  /** Rounds done in `required`, when it's a practice done in rounds. */
  rounds: number;
  onOpen: (lessonId: string) => void;
}) {
  const title = required.title.replace(/^Practice:\s*/, '');
  return (
    <div className="lesson locked-lesson" data-testid="lesson-locked">
      <LessonProgress at={1} parts={lessonParts(lesson)} name={lesson.introHeading ?? ui('lesson.part-intro').text.trim()} lesson={`Lesson ${lesson.number} · ${lesson.title}`} />
      <h2>{lesson.introHeading ?? lesson.title}</h2>
      <div className="locked-body">
        {/* The lesson, out of reach until it opens: not readable, focusable or clickable. */}
        <div className="locked-preview" inert aria-hidden="true">
          <Markdown copy={lesson.intro} className="prose" />
        </div>
        <div className="locked-card" role="note">
          <svg className="locked-icon" viewBox="0 0 24 24" width="28" height="28" aria-hidden="true">
            <rect x="5" y="11" width="14" height="10" rx="2" fill="currentColor" />
            <path d="M8 11V8a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" strokeWidth="2" />
          </svg>
          <h3>Opens after {title}</h3>
          {/* TODO: this copy is about the Sight Reading practices. When another lesson gets `requires`, give each lock its own text. */}
          <Markdown copy={ui('lesson.locked')} />
          {required.rounds && (
            <p className="muted small">
              {Math.min(rounds, required.rounds.toComplete)} of {required.rounds.toComplete} rounds done
            </p>
          )}
          <button type="button" className="primary" onClick={() => onOpen(required.id)}>
            Go to {title}
          </button>
        </div>
      </div>
    </div>
  );
}
