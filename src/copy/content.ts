// Copy from the Markdown files in src/content/, bundled at build time. Edit the
// files directly, or (in `npm run dev`) with the copy editor in the app.

import type { Copy } from '../engine/types';
import { parseCopyDoc, type CopyDoc } from './format';

const raw = import.meta.glob<string>('../content/**/*.md', { query: '?raw', import: 'default', eager: true });

const docs = new Map<string, CopyDoc>(
  Object.entries(raw).map(([path, src]) => [path.replace(/^\.\.\/content\//, ''), parseCopyDoc(src)]),
);

/** A copy file, by its path under src/content/. */
export function copyDoc(file: string): CopyDoc {
  const doc = docs.get(file);
  if (!doc) throw new Error(`No copy file src/content/${file}`);
  return doc;
}

/** One section of a file (or its intro, when `section` is null), if it exists. */
export function findCopy(file: string, section: string | null): Copy | undefined {
  const doc = copyDoc(file);
  if (section === null) return { text: doc.intro, file, section: null };
  const key = section.normalize('NFC');
  const found = doc.sections.find((s) => s.key === key);
  return found && { text: found.body, file, section: found.key };
}

/** Like findCopy, but the section must exist. */
export function copy(file: string, section: string | null): Copy {
  const found = findCopy(file, section);
  if (!found) throw new Error(`No section "## ${section}" in src/content/${file}`);
  return found;
}

/** Every section of a file, in order. */
export function copySections(file: string): Copy[] {
  return copyDoc(file).sections.map((s) => ({ text: s.body, file, section: s.key }));
}

/** The sentences in src/content/ui.md, by their `##` heading. */
export const UI_KEYS = [
  'sign-in.lede',
  'sign-in.body',
  'sign-in.skip-note',
  'sync.signed-out',
  'lesson.letters-hint',
  'lesson.practice-intro',
  'quiz.name-prompt',
  'quiz.letter-prompt',
  'quiz.translit-prompt',
  'quiz.vowel-name-prompt',
  'quiz.vowel-letter-prompt',
  'quiz.vowel-translit-prompt',
  'quiz.length-prompt',
  'quiz.length-hint',
  'quiz.word-prompt',
  'quiz.syllable-prompt',
  'quiz.syllables-prompt',
  'quiz.pointed-word-prompt',
  'quiz.phrase-prompt',
  'quiz.sentence-prompt',
  'quiz.word-hyphens',
  'quiz.word-split',
  'quiz.word-vowels',
  'quiz.word-dots',
  'quiz.word-yod-apostrophe',
  'quiz.true-false-prompt',
  'quiz.choose-prompt',
  'practice.progress-started',
  'practice.round-one-done',
  'practice.progress-complete',
  'deck.practice-note',
  'study.nothing-due',
  'reference.hint',
] as const;

export type UiKey = (typeof UI_KEYS)[number];

export const ui = (key: UiKey): Copy => copy('ui.md', key);
