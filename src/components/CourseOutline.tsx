import { Markdown } from '../copy/Markdown';
import { lessonsIn, sectionFinished, sectionShown, type Lesson, type Section } from '../engine/lessons';
import { passageDone } from '../engine/phraseReading';
import type { LessonProgress, PracticeProgress } from '../engine/storage';
import { Link } from '../router/router';
import { LetterList } from './LessonScreen';

interface Props {
  sections: Section[];
  /** Finished lessons. */
  done: LessonProgress;
  /** Rounds done in lessons meant to be repeated. */
  practice: PracticeProgress;
  /** The first unfinished lesson in the course. */
  upNext?: string;
  /** The lesson to complete before this one opens, if it's locked. */
  lockOf: (lesson: Lesson) => Lesson | undefined;
  /** Sections shown or hidden by hand, by ID (loadSectionChoices). */
  shown: Record<string, boolean>;
  /** Show or hide a section's lessons. */
  onToggle: (section: Section, shown: boolean) => void;
}

/**
 * The course on the Lessons screen: numbered sections, each with its lessons
 * and subsections. Tapping a section's heading hides or shows them; a section
 * is hidden on its own once all its lessons are done (sectionShown).
 */
export function CourseOutline(props: Props) {
  return (
    <div className="course">
      {props.sections.map((s) => (
        <SectionView key={s.id} section={s} depth={0} {...props} />
      ))}
    </div>
  );
}

function SectionView(props: Props & { section: Section; depth: number }) {
  const { section, depth, done, practice, upNext, lockOf, shown, onToggle } = props;
  const all = lessonsIn([section]);
  const finished = all.filter((l) => done[l.id]).length;
  const complete = sectionFinished(section, done);
  const open = sectionShown(section, done, shown);
  // Hidden by hand with the next lesson in it: say so, as its tile isn't there to.
  const holdsNext = !open && upNext !== undefined && all.some((l) => l.id === upNext);
  const Heading = depth === 0 ? 'h3' : 'h4';
  const body = `section-body-${section.id}`;
  return (
    <section className={`course-section depth-${depth}${open ? '' : ' hidden-section'}`} data-section={section.id}>
      <Heading className="section-title">
        <button
          type="button"
          className="section-toggle"
          aria-expanded={open}
          aria-controls={body}
          onClick={() => onToggle(section, !open)}
        >
          <Chevron />
          <span className="section-heading-text">
            <span className="section-number">{depth === 0 ? `Section ${section.number}` : section.number}</span>
            <span className="section-name">{section.title}</span>
            {complete ? (
              <span className="section-status finished">
                <span className="section-check" aria-hidden="true">
                  ✓
                </span>
                All {all.length} done
              </span>
            ) : (
              <span className="section-status">{all.length === 0 ? 'Coming soon' : `${finished} of ${all.length} done`}</span>
            )}
            {holdsNext && <span className="section-next">Up next inside</span>}
          </span>
        </button>
      </Heading>
      {open && (
        <div id={body}>
          <Markdown copy={section.intro} className="section-intro" />
          {section.lessons.length > 0 && (
            <ol className="lesson-list">
              {section.lessons.map((l) => (
                <li key={l.id}>
                  <LessonTile
                    lesson={l}
                    done={!!done[l.id]}
                    rounds={practice[l.id]?.rounds ?? 0}
                    next={l.id === upNext}
                    locked={!!lockOf(l)}
                  />
                </li>
              ))}
            </ol>
          )}
          {section.sections.map((s) => (
            <SectionView key={s.id} {...props} section={s} depth={depth + 1} />
          ))}
        </div>
      )}
    </section>
  );
}

function Chevron() {
  return (
    <svg className="section-chevron" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      <path d="M9 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** A lesson in a list, as Lessons shows it (and Practice, for the practices past the recommended one). */
export function LessonTile({
  lesson,
  done,
  rounds,
  next,
  locked,
  title = lesson.title,
}: {
  lesson: Lesson;
  done: boolean;
  /** Words lessons: rounds done. */
  rounds: number;
  next: boolean;
  /** Opens once an earlier lesson is complete. It can still be opened, to see what that is. */
  locked: boolean;
  /** Instead of the lesson's own title. */
  title?: string;
}) {
  const plural = (n: number) => `${n} round${n === 1 ? '' : 's'}`;
  const status = locked
    ? 'Locked'
    : lesson.kind === 'words'
      ? done
        ? rounds > 0
          ? `Done · ${plural(rounds)}`
          : 'Done'
        : rounds > 0
          ? lesson.rounds?.phrases
            ? `${passageDone(lesson.rounds.phrases, rounds, lesson.rounds.passage?.ramp)}% done` // how much of the passage is read says how far along it is
            : `${rounds} of ${lesson.rounds?.toComplete} rounds`
          : next
            ? 'Up next'
            : ''
      : done
        ? 'Done'
        : next
          ? 'Up next'
          : '';
  return (
    <Link
      to={{ name: 'lesson', lessonId: lesson.id, page: 1 }}
      className={`lesson-tile ${locked ? 'locked' : done ? 'done' : next ? 'next' : ''}`}
      data-lesson={lesson.id}
    >
      <span className="lesson-number" aria-hidden="true">
        {locked ? <LockIcon /> : done ? '✓' : lesson.number}
      </span>
      <span className="lesson-text">
        <span className="deck-title">{title}</span>
        {lesson.preview.length > 0 && <LetterList items={lesson.preview} className="lesson-preview" />}
        <span className="lesson-status">{status}</span>
      </span>
    </Link>
  );
}

function LockIcon() {
  return (
    <svg viewBox="0 0 24 24" width="14" height="14">
      <rect x="5" y="11" width="14" height="10" rx="2" fill="currentColor" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" strokeWidth="2.5" />
    </svg>
  );
}
