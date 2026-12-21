import { useEffect, type RefObject } from 'react';

/** Room left above the session bar when it's brought back into view, in CSS pixels. */
const GAP = 8;

/**
 * Where to scroll the page so the session bar is in view again, or null to
 * leave it where it is. Everything is in page coordinates (from the top of the
 * document). The box must stay in view above the keyboard: when there isn't
 * room for both, the page moves only as far as it can while keeping the box.
 */
export function barScrollTarget({ barTop, boxBottom, viewTop, viewHeight }: { barTop: number; boxBottom: number; viewTop: number; viewHeight: number }): number | null {
  if (barTop >= viewTop) return null; // already in view
  const lowest = boxBottom + GAP - viewHeight; // any further up and the box is under the keyboard
  const target = Math.max(barTop - GAP, lowest, 0);
  return target < viewTop ? target : null;
}

/**
 * On a phone, the keyboard covers the bottom half of the screen, and Safari
 * slides the page up to keep the answer box in sight. It slides it further
 * than it needs to, and leaves it there for the next question, so the session
 * bar and the progress bar end up hidden under the status bar at the top.
 *
 * While the box has focus, this brings them back into view: when a question
 * appears, and when the keyboard opens. It never pushes the box itself out of
 * sight, and it leaves the page alone while the learner scrolls.
 */
export function useSessionBarInView(input: RefObject<HTMLElement | null>, active: boolean) {
  useEffect(() => {
    const view = window.visualViewport;
    if (!active || !view) return;
    let frame = 0;
    const check = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const box = input.current;
        const bar = box?.closest('.session')?.querySelector('.session-bar');
        if (!box || !bar || document.activeElement !== box) return;
        const target = barScrollTarget({
          barTop: bar.getBoundingClientRect().top + window.scrollY,
          boxBottom: box.getBoundingClientRect().bottom + window.scrollY,
          viewTop: view.pageTop,
          viewHeight: view.height,
        });
        if (target !== null) window.scrollBy({ top: target - view.pageTop, behavior: 'instant' });
      });
    };
    check();
    // The keyboard opening (or closing) resizes the visible part of the page.
    view.addEventListener('resize', check);
    return () => {
      cancelAnimationFrame(frame);
      view.removeEventListener('resize', check);
    };
  }, [active]);
}
