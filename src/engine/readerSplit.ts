// The Bible reader on a computer: a section's text on the left, and a round of it
// in a panel on the right. How wide the panel is, and when it slides in or out.
// Pure functions; the layout is src/components/reader/ReaderSplit.tsx.

/** What the panel can be resized to in a window `total` wide: from about a third of it to just over half, and never so wide that the text is under 480px. */
export function panelLimits(total: number): { min: number; max: number } {
  const min = Math.max(380, Math.round(total * 0.32));
  return { min, max: Math.max(min, Math.min(Math.round(total * 0.55), total - 480)) };
}

/** The panel's width at a few window widths. Between them it goes evenly from one to the next, and past the last it keeps its share. */
const WIDTHS = [
  [1024, 430],
  [1280, 520],
  [1600, 762],
];

/** How wide the panel is, in a window `total` wide: as dragged to, or else its own width. Always within its limits. */
export function panelWidth(total: number, dragged: number | null = null): number {
  const { min, max } = panelLimits(total);
  return Math.min(max, Math.max(min, Math.round(dragged ?? ownWidth(total))));
}

function ownWidth(total: number): number {
  const [last, width] = WIDTHS[WIDTHS.length - 1];
  if (total >= last) return (total * width) / last;
  const i = total < WIDTHS[1][0] ? 0 : 1;
  const [[x0, y0], [x1, y1]] = [WIDTHS[i], WIDTHS[i + 1]];
  return y0 + ((total - x0) * (y1 - y0)) / (x1 - x0);
}

/** Whether going from one address to another opens the round beside a section's text or closes it, or neither: only from that section's own page, or back to it. */
export function slideOf(from: string, to: string): 'in' | 'out' | null {
  if (to === `${from}/read`) return 'in';
  return from === `${to}/read` ? 'out' : null;
}
