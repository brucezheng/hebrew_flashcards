import { Markdown } from '../copy/Markdown';
import { lessonsIn, type Lesson, type Section } from '../engine/lessons';
import type { LessonProgress } from '../engine/storage';
import { LetterList } from './LessonScreen';

interface Props {
  sections: Section[];
  /** Finished lessons. */
  done: LessonProgress;
  /** The first unfinished lesson in the course. */
  upNext?: string;
  onOpen: (lessonId: string) => void;
}

/** The course on the home screen: numbered sections, each with its lessons and subsections. */
export function CourseOutline(props: Props) {
  return (
    <div className="course">
      {props.sections.map((s) => (
        <SectionView key={s.id} section={s} depth={0} {...props} />
      ))}
    </div>
  );
}

function SectionView({ section, depth, done, upNext, onOpen }: Props & { section: Section; depth: number }) {
  const all = lessonsIn([section]);
  const finished = all.filter((l) => done[l.id]).length;
  const Heading = depth === 0 ? 'h3' : 'h4';
  return (
    <section className={`course-section depth-${depth}`} data-section={section.id}>
      <Heading className="section-title">
        <span className="section-number">{depth === 0 ? `Section ${section.number}` : section.number}</span>
        <span className="section-name">{section.title}</span>
        <span className="section-status">
          {all.length === 0 ? 'Coming soon' : `${finished} of ${all.length} done`}
        </span>
      </Heading>
      <Markdown copy={section.intro} className="section-intro" />
      {section.lessons.length > 0 && (
        <ol className="lesson-list">
          {section.lessons.map((l) => (
            <li key={l.id}>
              <LessonTile lesson={l} done={!!done[l.id]} next={l.id === upNext} onOpen={onOpen} />
            </li>
          ))}
        </ol>
      )}
      {section.sections.map((s) => (
        <SectionView key={s.id} section={s} depth={depth + 1} done={done} upNext={upNext} onOpen={onOpen} sections={[]} />
      ))}
    </section>
  );
}

function LessonTile({ lesson, done, next, onOpen }: { lesson: Lesson; done: boolean; next: boolean; onOpen: (id: string) => void }) {
  return (
    <button
      type="button"
      className={`lesson-tile ${done ? 'done' : next ? 'next' : ''}`}
      data-lesson={lesson.id}
      onClick={() => onOpen(lesson.id)}
    >
      <span className="lesson-number" aria-hidden="true">
        {done ? '✓' : lesson.number}
      </span>
      <span className="lesson-text">
        <span className="deck-title">{lesson.title}</span>
        {lesson.items.length > 0 && <LetterList items={lesson.items} className="lesson-preview" />}
        <span className="lesson-status">
          {done ? (lesson.kind === 'words' ? 'Done · practice anytime' : 'Done') : next ? 'Up next' : ''}
        </span>
      </span>
    </button>
  );
}
