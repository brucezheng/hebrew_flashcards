// A letter whose diacritic fades in and out, or from one place to another: the
// bare letter, with each of its marked forms laid over it, and only the one
// shown faded in. The forms are the font's own (בּ, וֹ), so the dot appears just
// where the font draws it, with nothing to measure. Used by the Dagesh demos
// and the Holem vav and Shureq demo.

import { nfc, stripPoints } from '../engine/hebrew';
import { He } from './Hebrew';

/**
 * `forms`: the letter with each mark it can carry (בּ; or וֹ and וּ). `shown`:
 * the one to show, or the bare letter for none. Screen readers get `shown`.
 */
export function MarkFade({ forms, shown, className = '' }: { forms: string[]; shown: string; className?: string }) {
  const bare = stripPoints(shown);
  return (
    <He className={className}>
      <span className="mark-fade" aria-hidden="true">
        {bare}
        {forms.map((form) => (
          <span key={form} className="mark-fade-form" style={{ opacity: nfc(form) === nfc(shown) ? 1 : 0 }}>
            {nfc(form)}
          </span>
        ))}
      </span>
      <span className="visually-hidden">{nfc(shown)}</span>
    </He>
  );
}
