// The streak's own page (/streak), opened from the header flame: today's fire
// and the way to its next level, the longest streak, the last few weeks day by day,
// and how the fire works. Everything on it is computed from the session log.

import { useMemo } from 'react';
import { Markdown } from '../copy/Markdown';
import { ui, type UiKey } from '../copy/content';
import type { DayCounts } from '../engine/sessions';
import { deriveStreak, LEVEL_RULES, longestStreak, OUT, streakDays, weeksUpTo, type StreakLevel } from '../engine/streak';
import { Flame, hintKey, LEVEL_CLASS, StreakProgress } from './Streak';

const line = (key: UiKey) => ui(key).text.trim();

const LEVEL_NAME: Record<StreakLevel, UiKey | null> = {
  [OUT]: null,
  0: 'streak.legend-embers',
  1: 'streak.legend-weak',
  2: 'streak.legend-steady',
  3: 'streak.legend-hot',
  4: 'streak.legend-superhot',
  5: 'streak.legend-supersuperhot',
};
const CELL_CLASS: Record<StreakLevel, string> = { [OUT]: '', 0: ' embers', 1: ' weak', 2: ' steady', 3: ' hot', 4: ' superhot', 5: ' supersuperhot' };
const LEVELS: StreakLevel[] = [0, 1, 2, 3, 4, 5];

export function StreakPage({ days, today }: { days: Record<string, DayCounts>; today: string }) {
  const walk = useMemo(() => streakDays(days, today), [days, today]);
  const state = deriveStreak(days, today);
  const longest = longestStreak(walk);
  const levels = useMemo(() => new Map(walk.map((d) => [d.day, d.level])), [walk]);
  const weeks = weeksUpTo(today, 12);
  // The legend names the surprise levels (above hot) only once one shows in the strip.
  const shown = Math.max(OUT, ...weeks.flat().map((d) => levels.get(d) ?? OUT));
  const legend = LEVELS.filter((l) => l <= LEVEL_RULES.announced || l <= shown);
  const weekdays = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

  return (
    <section className="home-section streak-page" data-testid="streak-page">
      <h2>{line('title.streak')}</h2>

      <div className={`streak-today ${LEVEL_CLASS[state.level]}`}>
        <span className="streak-medal">
          <Flame level={state.level} tight />
        </span>
        <div className="streak-up-body">
          <p className="streak-up-head">
            <span className="streak-up-count">{state.length}</span> <span className="streak-up-label">{line('streak.days')}</span>
          </p>
          <p className="streak-today-hint">{line(hintKey(state))}</p>
          <StreakProgress state={state} />
        </div>
      </div>

      <p className="streak-longest" data-testid="streak-longest">
        {line('streak.longest')} <strong>{longest}</strong> {line(longest === 1 ? 'streak.day' : 'streak.days-plural')}
      </p>

      <h3>{line('streak.recent')}</h3>
      <div className="streak-strip" role="img" aria-label={line('streak.recent')}>
        <div className="streak-strip-weekdays" aria-hidden="true">
          {weekdays.map((d, i) => (
            <span key={i}>{d}</span>
          ))}
        </div>
        {weeks.map((week) => (
          <div className="streak-strip-week" key={week[0]}>
            {week.map((day) => {
              const level = levels.get(day) ?? OUT;
              const name = LEVEL_NAME[level];
              const future = day > today;
              return (
                <span
                  key={day}
                  className={`streak-day${CELL_CLASS[level]}${day === today ? ' today' : ''}${future ? ' future' : ''}`}
                  title={future ? undefined : name ? `${day}: ${line(name)}` : day}
                  data-day={day}
                  data-level={level}
                />
              );
            })}
          </div>
        ))}
      </div>
      <p className="streak-legend" aria-hidden="true">
        {legend.map((l) => (
          <span className="streak-legend-item" key={l}>
            <span className={`streak-day${CELL_CLASS[l]}`} /> {line(LEVEL_NAME[l]!)}
          </span>
        ))}
      </p>

      <Markdown copy={ui('streak.how')} className="prose streak-how" />
    </section>
  );
}
