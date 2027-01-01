// The bar beside a section's running text, in one piece a verse (the Bible
// reader's section page). Read from top to bottom it's the text itself: a verse
// that starts halfway along a line has its piece start halfway down that line.
// Pure geometry, from where the verses are on the page.

/** Part of a verse on one line, from the paragraph's left and top. */
export interface TextRect {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

export interface GutterPiece {
  y: number;
  height: number;
}

/** Between one piece and the next. */
const GAP = 3;
/** A verse that starts this close to the start of its line, as a share of the line, starts at the top of it. */
const SNAP = 0.04;

/** One piece from the first of `verses` to the last, without the gaps between them: verses one after another. Null with none, or before they're drawn. */
export function pieceAlong(pieces: GutterPiece[], verses: number[]): GutterPiece | null {
  const [first, last] = [pieces[verses[0]], pieces[verses[verses.length - 1]]];
  return first && last ? { y: first.y, height: last.y + last.height - first.y } : null;
}

/** A piece for each verse, in order, from its rects. The lines are read from the right. */
export function verseGutter(verses: TextRect[][], { width, lineHeight }: { width: number; lineHeight: number }): GutterPiece[] {
  const lineOf = (r: TextRect) => Math.floor((r.top + r.bottom) / 2 / lineHeight);
  let end = 0;
  const starts = verses.map((rects) => {
    // The space before a line break can leave an empty rect behind.
    const drawn = rects.filter((r) => r.right - r.left > 1);
    if (drawn.length === 0) return end;
    const line = Math.min(...drawn.map(lineOf));
    const right = Math.max(...drawn.filter((r) => lineOf(r) === line).map((r) => r.right));
    const along = Math.min(1, Math.max(0, (width - right) / width));
    end = Math.max(end, (Math.max(...drawn.map(lineOf)) + 1) * lineHeight);
    return (line + (along < SNAP ? 0 : along)) * lineHeight;
  });
  return starts.map((y, i) => ({ y: y + GAP / 2, height: Math.max(GAP, (starts[i + 1] ?? end) - y - GAP) }));
}
