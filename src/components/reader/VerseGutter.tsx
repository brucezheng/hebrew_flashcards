// The bar down the side of a section's text, where its lines start: a piece a
// verse, in the blue of how many times it's been read (readStep), and beside it
// a thin line along the verse to read next. Drawn from where the verses are on
// the page (verseGutter), and again when that changes.

import { useLayoutEffect, useRef, useState } from 'react';
import { readStep } from '../../engine/bibleReader';
import { verseGutter, type GutterPiece } from '../../engine/verseGutter';

/** Goes in the text, after its verses: elements with `data-verse`. `reads`: how many times each has been read. `next`: the one to read next, from 0. */
export function VerseGutter({ reads, next }: { reads: number[]; next: number | null }) {
  const svg = useRef<SVGSVGElement>(null);
  const [pieces, setPieces] = useState<GutterPiece[]>([]);
  // What's read says which verse is next, and its number, filled in, is wider than the others.
  const text = reads.join();
  useLayoutEffect(() => {
    const page = svg.current?.parentElement;
    if (!page) return;
    const measure = () => {
      const at = page.getBoundingClientRect();
      if (at.width === 0) return;
      const verses = Array.from(page.querySelectorAll('[data-verse]'), (verse) =>
        Array.from(verse.getClientRects(), (r) => ({ left: r.left - at.left, right: r.right - at.left, top: r.top - at.top, bottom: r.bottom - at.top })),
      );
      const drawn = verseGutter(verses, { width: at.width, lineHeight: parseFloat(getComputedStyle(page).lineHeight) });
      setPieces((now) => (JSON.stringify(now) === JSON.stringify(drawn) ? now : drawn));
    };
    measure();
    const sized = new ResizeObserver(measure);
    sized.observe(page);
    // A font that comes in late moves the words, often without changing the text's size.
    document.fonts?.addEventListener('loadingdone', measure);
    void document.fonts?.ready.then(measure);
    return () => {
      sized.disconnect();
      document.fonts?.removeEventListener('loadingdone', measure);
    };
  }, [text]);
  return (
    <svg ref={svg} className="reader-gutter" aria-hidden="true">
      {pieces.map((piece, i) => (
        <rect key={i} className={`read-${readStep(reads[i] ?? 0)}`} width="6" rx="3" {...piece} />
      ))}
      {next !== null && pieces[next] && <rect className="next" x="9" width="3" rx="1.5" {...pieces[next]} />}
    </svg>
  );
}
