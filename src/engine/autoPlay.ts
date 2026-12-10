// The rules behind auto-play (components/AutoPlay.tsx): where it goes next, and
// what counts as the learner taking over.

/** How long auto-play stays on each step, in ms. */
export const AUTO_PLAY_MS = 5000;

/**
 * The step after `index` of `count`, or null where auto-play ends: after the
 * last step, unless it loops back to the first.
 */
export function nextStep(index: number, count: number, loop = false): number | null {
  if (count < 2) return null;
  if (index + 1 < count) return index + 1;
  return loop ? 0 : null;
}

/** Keys that only scroll the page when nothing has focus. */
const SCROLL_KEYS = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'PageUp', 'PageDown', 'Home', 'End', ' ']);

/**
 * Whether a key press means the learner is taking over. Any key on a focused
 * control does, and so does any key with nothing focused, but for one that just
 * scrolls the page down to (or past) the demo.
 */
export function keyTakesOver(key: string, onControl: boolean): boolean {
  return onControl || !SCROLL_KEYS.has(key);
}
