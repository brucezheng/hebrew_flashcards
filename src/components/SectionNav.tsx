// The top bar's links to the app's sections: Lessons, and Practice once the
// learner has unlocked a practice (unlockedPractices). Each has an icon, and on a narrow screen the icon is all that shows (the name is
// still there for screen readers), so the bar never needs a menu.
//
// They're also the way out of a lesson: there's no Back button in the bar.
// Lessons, from a lesson, goes up a level the way Esc does (Link's `up`).

import type { ReactNode } from 'react';
import { ui } from '../copy/content';
import { Link } from '../router/router';
import type { Route } from '../router/routes';

type Section = 'lessons' | 'practice';

/**
 * The flashcard decks from an earlier version of the app aren't one of these:
 * they're at /legacy, for anyone who types it. Nor is Reference (the alphabet
 * and paradigm tables), at /reference.
 */
const SECTIONS: { id: Section; route: Route; label: () => string; icon: ReactNode }[] = [
  { id: 'lessons', route: { name: 'lessons' }, label: () => ui('nav.lessons').text.trim(), icon: <BookIcon /> },
  { id: 'practice', route: { name: 'practice' }, label: () => ui('nav.practice').text.trim(), icon: <TargetIcon /> },
];

/** The section a screen belongs to: a lesson (a practice too) is in Lessons; Reference and the screens at /legacy are in neither. */
function sectionOf(route: Route): Section | null {
  if (route.name === 'lessons' || route.name === 'lesson') return 'lessons';
  if (route.name === 'practice') return 'practice';
  return null;
}

/** `practice`: whether to show Practice, which is there once a practice is unlocked. */
export function SectionNav({ route, practice }: { route: Route; practice: boolean }) {
  const here = sectionOf(route);
  return (
    <nav className="section-nav">
      {SECTIONS.filter((s) => s.id !== 'practice' || practice).map((s) => {
        const on = here === s.id;
        // The section's own screen is the page; a lesson is only somewhere inside it.
        const current = on ? (route.name === s.route.name ? 'page' : 'true') : undefined;
        return (
          <Link key={s.id} to={s.route} up className={`section-link${on ? ' on' : ''}`} aria-current={current}>
            {s.icon}
            <span className="section-label">{s.label()}</span>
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

/** A target: practice aims at a skill. Also on a practice's intro, beside how far along it is. */
export function TargetIcon({ className = 'section-icon' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="5" />
      <circle cx="12" cy="12" r="1" />
    </svg>
  );
}
