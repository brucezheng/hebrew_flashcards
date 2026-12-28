// Over and under a lesson's pages: how far through the lesson they are, and the
// ways back and on. A run of questions has its own bar instead (Question.tsx).

import { useRef, type ReactNode } from 'react';
import { usePinned } from './usePinned';

/**
 * A segment for each part of the lesson (its introduction, each thing it
 * teaches, its practice), filled up to the one on screen. Under them, that
 * part's name and which of its kind it is on the left, and the lesson on the right.
 */
export function LessonProgress({ at, parts, name, count, lesson }: { /** The part on screen, from 1. */ at: number; parts: number; name: string; /** "letter 2 of 4". */ count?: string; /** "Lesson 2 · Alef to Dalet". */ lesson: string }) {
  return (
    <div className="lesson-progress" data-testid="lesson-progress" data-at={at} data-parts={parts}>
      {/* One part has nothing to be partway through. */}
      {parts > 1 && (
        <div className="lesson-segments" aria-hidden="true">
          {Array.from({ length: parts }, (_, i) => (
            <span key={i} className={i < at ? 'on' : ''} />
          ))}
        </div>
      )}
      <p className="lesson-place">
        <span>
          <strong>{name}</strong>
          {count && ` · ${count}`}
        </span>
        <span>{lesson}</span>
      </p>
    </div>
  );
}

/** Back, any other ways on, and the main one, at the foot of the screen, where they stay as the page scrolls. The main way on is the last child. */
export function LessonFooter({ onBack, children }: { onBack?: () => void; children: ReactNode }) {
  const foot = useRef<HTMLDivElement>(null);
  usePinned(foot);
  return (
    <div ref={foot} className="lesson-foot pinned">
      <div className="lesson-foot-row">
        {onBack && (
          <button type="button" className="secondary" onClick={onBack}>
            Back
          </button>
        )}
        {children}
      </div>
    </div>
  );
}
