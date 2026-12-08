// The Phoenician alphabet as a chart, for lesson pages: `![…](demo:phoenician-chart)`.
// The same white cards as the whole-alphabet chart (LetterChart.tsx), each with
// the letter's outline, its name and the letter scholars write its sound with.
// Just to look at: nothing to click or play. Left to right, like the alphabet
// chart and the family tree, though Phoenician was written the other way.

import { HISTORY_LETTERS } from '../data/letterHistory';
import { PHOENICIAN_GLYPHS } from '../data/phoenicianGlyphs';

export function PhoenicianChart({ alt }: { alt: string }) {
  return (
    <div className="letter-chart alphabet">
      <ul className="letter-chart-grid" aria-label={alt}>
        {HISTORY_LETTERS.phoenician.map((l) => {
          const g = PHOENICIAN_GLYPHS[l.glyph ?? ''];
          return (
            <li key={l.id} className="letter-tile static" aria-label={`${l.name}, ${l.romanized}`}>
              <svg className="letter-tile-glyph" viewBox={g.viewBox} aria-hidden="true">
                <path d={g.d} />
              </svg>
              <span className="letter-tile-name" aria-hidden="true">{l.name}</span>
              <span className="letter-tile-sound" aria-hidden="true">{l.romanized}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
