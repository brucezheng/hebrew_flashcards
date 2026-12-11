// The rules behind auto-play (components/AutoPlay.tsx): where it goes next, and
// what counts as the learner taking over.

/** How long auto-play stays on each step, in ms. */
export const AUTO_PLAY_MS = 5000;

/** How long the learner leaves a demo alone, after using it, before auto-play carries on, in ms. */
export const AUTO_PLAY_RESUME_MS = 30_000;

/**
 * The step after `index` of `count`, or null where auto-play ends: after the
 * last step, unless it loops back to the first.
 */
export function nextStep(index: number, count: number, loop = false): number | null {
  if (count < 2) return null;
  if (index + 1 < count) return index + 1;
  return loop ? 0 : null;
}

/**
 * Keys that only move focus about, scroll the page, or do nothing alone, so
 * pressing one on a demo's control isn't using it. (Arrows, Home and End can
 * work a control, like a tab list, so they count.)
 */
const PASSING_KEYS = new Set(['Tab', 'Shift', 'Control', 'Alt', 'Meta', 'CapsLock', 'Escape', 'PageUp', 'PageDown']);

/** Whether pressing `key` on one of a demo's controls is using it, which stops auto-play. */
export const keyUsesControl = (key: string): boolean => !PASSING_KEYS.has(key);
