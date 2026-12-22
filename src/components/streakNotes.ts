// The notes on the streak page's days, shown on hover, focus or a tap: what
// happened on a day gone by, how today's fire is doing, and where the fire will
// be on a day still to come if nothing's finished before it.

import { ui, type UiKey } from '../copy/content';
import { daysBetween, EMBERS, levelAfter, OUT, shiftDay, type streakDays, type StreakLevel, type StreakState } from '../engine/streak';

const line = (key: UiKey) => ui(key).text.trim();
const fill = (key: UiKey, values: Record<string, string | number>) => Object.entries(values).reduce((text, [k, v]) => text.replaceAll(`{${k}}`, String(v)), line(key));

export const LEVEL_NAME: Record<StreakLevel, UiKey | null> = {
  [OUT]: null,
  0: 'streak.legend-embers',
  1: 'streak.legend-weak',
  2: 'streak.legend-steady',
  3: 'streak.legend-hot',
  4: 'streak.legend-superhot',
  5: 'streak.legend-supersuperhot',
};

/** A level as it reads mid-sentence: "steady". */
const levelWord = (level: StreakLevel) => {
  const name = LEVEL_NAME[level];
  return name ? line(name).toLowerCase() : '';
};

/** The note on a day after today, from today's level. Once the fire is out, only the first day without it has one. */
export function comingNote(level: StreakLevel, today: string, day: string, when: string): string | null {
  const ahead = daysBetween(today, day);
  const then = levelAfter(level, ahead);
  if (then === OUT) {
    if (levelAfter(level, ahead - 1) === OUT) return null;
    return ahead === 1 ? line('streak.tomorrow-out') : fill('streak.later-out', { day: when });
  }
  if (ahead === 1) return fill('streak.tomorrow-drops', { level: levelWord(then) });
  return then === EMBERS ? fill('streak.later-embers', { day: when }) : fill('streak.later-drops', { level: levelWord(then), day: when });
}

/** The note on today, from the streak as the rest of the page shows it. None when there's no fire. */
export function todayNote({ level, sessionsToday: n }: StreakState): string | null {
  if (level === OUT) return null;
  if (n > 0) return fill(n === 1 ? 'streak.today-finished-one' : 'streak.today-finished', { n, level: levelWord(level) });
  return level === EMBERS ? line('streak.today-carried-embers') : fill('streak.today-carried', { level: levelWord(level) });
}

/**
 * The note on a day before today, from the days streakDays walks through. None
 * for a day with no fire, except the one it went out on. `when` is how the note
 * names the day.
 */
export function dayNote(walk: ReturnType<typeof streakDays>, day: string, when: string): string | null {
  const d = walk.find((w) => w.day === day);
  if (!d) return null;
  const before = walk.find((w) => w.day === shiftDay(day, -1))?.length ?? 0;
  const level = levelWord(d.level);

  if (d.level === OUT) return before > 0 ? fill('streak.past-out', { day: when }) : null;
  const rested = d.sessions === 0;
  const did = rested ? fill('streak.past-rest', { day: when }) : fill(d.sessions === 1 ? 'streak.past-finished-one' : 'streak.past-finished', { day: when, n: d.sessions });
  if (before === 0) return `${did} ${line('streak.past-started')}`;
  if (d.length > before) return `${did} ${fill(rested ? 'streak.past-rest-grew' : 'streak.past-grew', { level, n: d.length })}`;
  return `${did} ${d.level === EMBERS ? line('streak.past-held-embers') : fill('streak.past-held', { level })}`;
}
