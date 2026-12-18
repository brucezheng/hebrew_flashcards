// The top bar's links to the app's sections: Lessons, and Practice once the
// learner has unlocked a practice (unlockedPractices). Each has an icon, and on a narrow screen the icon is all that shows (the name is
// still there for screen readers), so the bar never needs a menu.
//
// They're also the way out of a lesson: there's no Back button in the bar.
// Lessons, from a lesson, goes up a level the way Esc does (Link's `up`).

import { useId, type ReactNode } from 'react';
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

/** A target: practice aims at a skill. */
function TargetIcon() {
  return (
    <svg className="section-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="5" />
      <circle cx="12" cy="12" r="1" />
    </svg>
  );
}

/**
 * The Practice tab's target, drawn solid at the size of the streak card's
 * flame, for the box at the top of a practice. Once a round is done it has an
 * arrow in it (`hit`). One colour (currentColor); the rings stop short of the
 * shaft so the arrow stands out where it crosses them. The box is cropped to
 * the drawing, the target's alone without the arrow, so the rings are the same
 * size either way when the empty one is drawn shorter.
 */
export function TargetArrowIcon({ hit, className }: { hit: boolean; className?: string }) {
  // useId's id has characters a url(#…) reference can't hold.
  const gap = `target-gap-${useId().replace(/[^\w-]/g, '')}`;
  const rings = (
    <g fill="currentColor" fillRule="evenodd">
      <path d="M20 9a19 19 0 1 1 0 38 19 19 0 1 1 0-38Zm0 6a13 13 0 1 0 0 26 13 13 0 1 0 0-26Z" />
      <path d="M20 19a9 9 0 1 1 0 18 9 9 0 1 1 0-18Zm0 5a4 4 0 1 0 0 8 4 4 0 1 0 0-8Z" />
    </g>
  );
  if (!hit) {
    return (
      <svg className={`${className ?? ''} empty`} viewBox="1 9 38 38" aria-hidden="true" focusable="false">
        {rings}
      </svg>
    );
  }
  return (
    <svg className={className} viewBox="1 0.5 47 46.5" aria-hidden="true" focusable="false">
      <mask id={gap}>
        <rect width="48" height="48" fill="white" />
        <line x1="20" y1="28" x2="43.5" y2="4.5" stroke="black" strokeWidth="7" strokeLinecap="round" />
      </mask>
      <g mask={`url(#${gap})`}>{rings}</g>
      <line x1="20" y1="28" x2="43.5" y2="4.5" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
      {/* Two pairs of feathers at the tail. */}
      <path
        d="M43.5 4.5l-1.2-4-3.6 3.6 1 4ZM43.5 4.5l4 1.2-3.6 3.6-4-1ZM39.2 8.8l-1.2-4-3.6 3.6 1 4ZM39.2 8.8l4 1.2-3.6 3.6-4-1Z"
        fill="currentColor"
      />
    </svg>
  );
}
