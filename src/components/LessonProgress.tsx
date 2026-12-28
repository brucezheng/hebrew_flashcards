// Over and under a lesson's pages: how far through the lesson they are, and the
// ways back and on. A run of questions has its own bar instead (Question.tsx).

import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { useInPage, usePinned } from './usePinned';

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

/**
 * Back, any other ways on, and the main one (the last child). On a wide screen
 * they come right after what's on the page (IN_PAGE). On a phone they're pinned
 * to the foot of the screen, with a line over them when the page scrolls under.
 */
export function LessonFooter({ onBack, children }: { onBack?: () => void; children: ReactNode }) {
  const foot = useRef<HTMLDivElement>(null);
  const inPage = useInPage();
  const scrolls = usePageScrolls();
  usePinned(foot, undefined, !inPage);
  return (
    <div ref={foot} className={`lesson-foot ${inPage ? '' : 'pinned'} ${scrolls && !inPage ? 'over' : ''}`}>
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

/** Whether there's more on the page than fits on the screen, kept up to date as either changes size. */
function usePageScrolls(): boolean {
  const [scrolls, setScrolls] = useState(false);
  useLayoutEffect(() => {
    const root = document.documentElement;
    const look = () => setScrolls(root.scrollHeight > root.clientHeight + 1);
    look();
    const sized = new ResizeObserver(look);
    sized.observe(document.body);
    window.addEventListener('resize', look);
    return () => {
      sized.disconnect();
      window.removeEventListener('resize', look);
    };
  }, []);
  return scrolls;
}
