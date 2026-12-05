// The daily streak: a flame and a count in the header, and a bigger one on the
// screen at the end of a lesson or round when the streak has just gone up.

import { Markdown } from '../copy/Markdown';
import { ui } from '../copy/content';

function Flame() {
  return (
    <svg className="flame" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="M12 1.5c.9 3.4-.4 5.6-2.2 7.6C8 11.1 5.5 13.2 5.5 16.6c0 3.4 2.9 5.9 6.5 5.9s6.5-2.5 6.5-6c0-2.9-1.5-5-3-6.6-.2 1.7-1 3-2.3 3.6.7-4.4-.1-8.6-1.2-12Z" />
    </svg>
  );
}

const days = (n: number) => `${n}-day streak`;

/** The header's streak: lit once today counts, dim until then. */
export function StreakBadge({ count, today }: { count: number; today: boolean }) {
  const hint =
    count === 0
      ? 'Finish a lesson or a round of practice to start a streak.'
      : today
        ? `${days(count)}. Today counts!`
        : `${days(count)}. Finish a lesson or a round of practice today to keep it going.`;
  return (
    <span className={`streak-badge${today ? ' lit' : ''}`} title={hint} aria-label={hint} data-testid="streak-badge">
      <Flame />
      <span className="streak-count">{count}</span>
    </span>
  );
}

/** On the end-of-lesson screen, the day the streak goes up. */
export function StreakUp({ count }: { count: number }) {
  return (
    <div className="streak-up" role="status" data-testid="streak-up">
      <p className="streak-up-head">
        <Flame />
        <span className="streak-up-count">{count}</span>
        <span className="streak-up-label">day streak</span>
      </p>
      <Markdown copy={ui(count === 1 ? 'streak.started' : 'streak.extended')} className="muted" />
    </div>
  );
}
