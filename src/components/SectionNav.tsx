// The top bar's links to the app's two sections, Lessons and Reference. Each
// has an icon, and on a narrow screen the icon is all that shows (the name is
// still there for screen readers), so the bar never needs a menu.
//
// They're also the way out of a lesson: there's no Back button in the bar.
// Lessons, from a lesson, goes up a level the way Esc does.

import type { MouseEvent, ReactNode } from 'react';
import { Link } from '../router/router';
import { parentOf, routePath, type Route } from '../router/routes';

type Section = 'lessons' | 'reference';

/**
 * The flashcard decks from an earlier version of the app aren't one of these:
 * they're at /legacy, for anyone who types it.
 */
const SECTIONS: { id: Section; route: Route; label: string; icon: ReactNode }[] = [
  { id: 'lessons', route: { name: 'lessons' }, label: 'Lessons', icon: <BookIcon /> },
  { id: 'reference', route: { name: 'reference', tab: 'alphabet' }, label: 'Reference', icon: <TableIcon /> },
];

/** The section a screen belongs to: a lesson is in Lessons, the screens at /legacy are in neither. */
function sectionOf(route: Route): Section | null {
  if (route.name === 'lessons' || route.name === 'lesson') return 'lessons';
  if (route.name === 'reference') return 'reference';
  return null;
}

/** `onUp`: go up a level, as Esc does (the router's `up`). */
export function SectionNav({ route, onUp }: { route: Route; onUp: () => void }) {
  const here = sectionOf(route);
  const parent = parentOf(route);
  return (
    <nav className="section-nav">
      {SECTIONS.map((s) => {
        const on = here === s.id;
        // The section's own screen is the page; a lesson is only somewhere inside it.
        const current = on ? (route.name === s.route.name ? 'page' : 'true') : undefined;
        // The link to the screen one level up (Lessons, from a lesson) goes up as Esc
        // does: back through history when that's where this screen was opened from,
        // rather than adding an entry. A click that opens a new tab is left alone.
        const goesUp = parent !== null && routePath(parent) === routePath(s.route);
        const up = (e: MouseEvent) => {
          if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
          e.preventDefault();
          onUp();
        };
        return (
          <Link key={s.id} to={s.route} className={`section-link${on ? ' on' : ''}`} aria-current={current} onClick={goesUp ? up : undefined}>
            {s.icon}
            <span className="section-label">{s.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

/** An open book: the lessons. */
function BookIcon() {
  return (
    <svg className="section-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="M2 4h6a4 4 0 0 1 4 4v13a3 3 0 0 0-3-3H2Z" />
      <path d="M22 4h-6a4 4 0 0 0-4 4v13a3 3 0 0 1 3-3h7Z" />
    </svg>
  );
}

/** A table: the reference holds tables (the alphabet, the paradigms). */
function TableIcon() {
  return (
    <svg className="section-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <rect x="3" y="3" width="18" height="18" rx="2" />
      <path d="M3 9h18M3 15h18M10 3v18" />
    </svg>
  );
}
