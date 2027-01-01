// The top bar's links to the app's sections: Lessons; Vocab, the learner's words; and Practice once the
// learner has unlocked a practice (unlockedPractices). Each has an icon, and on a narrow screen the icon is all that shows (the name is
// still there for screen readers), so the bar never needs a menu.
//
// They're also the way out of a lesson: there's no Back button in the bar.
// Lessons, from a lesson, goes up a level the way Esc does (Link's `up`).

import type { ReactNode } from 'react';
import { ui } from '../copy/content';
import { Link } from '../router/router';
import type { Route } from '../router/routes';

type Section = 'lessons' | 'vocab' | 'practice';

const SECTIONS: { id: Section; route: Route; label: () => string; icon: ReactNode }[] = [
  { id: 'lessons', route: { name: 'lessons' }, label: () => ui('nav.lessons').text.trim(), icon: <BookIcon /> },
  { id: 'vocab', route: { name: 'vocab', screen: '' }, label: () => ui('nav.vocab').text.trim(), icon: <SproutIcon /> },
  { id: 'practice', route: { name: 'practice' }, label: () => ui('nav.practice').text.trim(), icon: <TargetIcon /> },
];

/**
 * The section whose own screen this is, which is the one link underlined.
 * A lesson underlines neither: a practice is a lesson too, and you can get to
 * it from Practice as well as from Lessons, so underlining Lessons there would
 * say you're somewhere you might not have come from. The streak is in
 * neither section either.
 */
function sectionOf(route: Route): Section | null {
  if (route.name === 'lessons') return 'lessons';
  if (route.name === 'practice' || route.name === 'bible') return 'practice';
  // Its own tab only, as with Lessons: a word lesson or a review is a screen of its own.
  if (route.name === 'vocab' && !route.screen) return 'vocab';
  return null;
}

/**
 * `practice`: whether to show Practice, which is there once a practice is unlocked.
 * `newWord`: whether Vocab wears a dot, for a word collected since it was last opened (src/engine/vocabNews.ts).
 * `practiceNews`: what Practice wears while something in it is new (ReaderTabNews).
 */
export function SectionNav({ route, practice, newWord, practiceNews }: { route: Route; practice: boolean; newWord: boolean; practiceNews?: ReactNode }) {
  const here = sectionOf(route);
  const shown = { lessons: true, vocab: true, practice };
  return (
    <nav className="section-nav">
      {SECTIONS.filter((s) => shown[s.id]).map((s) => {
        const on = here === s.id;
        return (
          <Link key={s.id} to={s.route} up className={`section-link${on ? ' on' : ''}`} aria-current={on ? 'page' : undefined}>
            {s.icon}
            <span className="section-label">{s.label()}</span>
            {s.id === 'vocab' && newWord && (
              <>
                <span className="tab-dot" data-testid="new-word-dot" />
                <span className="visually-hidden">{ui('nav.vocab-new').text.trim()}</span>
              </>
            )}
            {s.id === 'practice' && practiceNews}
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

/** A sprout: the learner's words, which grow from New to Known as they're reviewed. */
function SproutIcon() {
  return (
    <svg className="section-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="M12 21v-9" />
      <path d="M12 12C12 7 8 5 4 5c0 4 3 7 8 7Z" />
      <path d="M12 14c0-4 3-6 8-6 0 4-3 6-8 6Z" />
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
