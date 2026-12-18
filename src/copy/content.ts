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
  'app.name',
  'sign-in.lede',
  'sign-in.body',
  'sync.signed-out',
  'speech.no-voice',
  'speech.failed',
  'settings.speech-log',
  'settings.speech-log-empty',
  'settings.speech-log-refresh',
  'settings.speech-log-copy',
  'settings.speech-log-copied',
  'title.reference',
  'nav.lessons',
  'nav.practice',
  'title.practice',
  'title.legacy',
  'home.all-done',
  'home.legacy-note',
  'lesson.letters-hint',
  'lesson.practice-intro',
  'lesson.vowels-hint',
  'lesson.vowels-practice-intro',
  'lesson.locked',
  'lesson.skip-ask',
  'quiz.name-prompt',
  'quiz.letter-prompt',
  'quiz.translit-prompt',
  'quiz.letter-name',
  'quiz.letter-vowels',
  'quiz.letter-both',
  'quiz.letter-both-other',
  'quiz.letter-long',
  'quiz.vowel-name-prompt',
  'quiz.vowel-prompt',
  'quiz.length-prompt',
  'quiz.length-answer',
  'quiz.quality-prompt',
  'quiz.quality-answer',
  'quiz.syllable-prompt',
  'quiz.syllable-no-vowel',
  'quiz.syllable-silent-sheva',
  'quiz.syllable-no-letter',
  'quiz.syllable-name',
  'quiz.syllable-long',
  'quiz.syllable-vowel-off',
  'quiz.syllable-silent',
  'quiz.sound-one-prompt',
  'quiz.sound-other-prompt',
  'quiz.sounds-prompt',
  'quiz.sound-same',
  'quiz.word-prompt',
  'quiz.word-vowels',
  'quiz.word-vowel-letters',
  'quiz.word-reversed',
  'quiz.word-letters-only',
  'quiz.word-vowel-slip',
  'quiz.word-vowel-left-out',
  'quiz.word-furtive',
  'quiz.word-divine-name',
  'quiz.word-yod-apostrophe',
  'quiz.het-tip',
  'quiz.word-variant-sound',
  'quiz.word-meaning-lead',
  'quiz.true-false-prompt',
  'practice.progress-new',
  'practice.progress-started',
  'practice.round-one-done',
  'practice.progress-complete',
  'practice.more',
  'practice.none',
  'deck.practice-note',
  'study.nothing-due',
  'reference.hint',
  'streak.days',
  'streak.none',
  'streak.embers',
  'streak.embers-keep',
  'streak.embers-alert',
  'streak.embers-alert-do',
  'streak.weak',
  'streak.steady',
  'streak.hot',
  'streak.superhot',
  'streak.supersuperhot',
  'streak.hot-today',
  'streak.superhot-today',
  'streak.supersuperhot-today',
  'streak.today-count',
  'streak.today-count-one',
  'streak.to-grow',
  'streak.to-steady',
  'streak.to-grow-label',
  'streak.to-hot',
  'streak.to-hot-label',
  'streak.started',
  'streak.back',
  'streak.extended',
  'streak.raised-hot',
  'streak.raised-superhot',
  'streak.raised-supersuperhot',
  'streak.see-page',
  'title.streak',
  'streak.longest',
  'streak.day',
  'streak.days-plural',
  'streak.this-week',
  'streak.past-weeks',
  'streak.today',
  'streak.tomorrow',
  'streak.day-n',
  'streak.tomorrow-drops',
  'streak.tomorrow-out',
  'streak.since',
  'streak.legend-embers',
  'streak.legend-weak',
  'streak.legend-steady',
  'streak.legend-hot',
  'streak.legend-superhot',
  'streak.legend-supersuperhot',
  'streak.how-title',
  'streak.title-embers',
  'streak.title-weak',
  'streak.title-steady',
  'streak.title-hot',
  'streak.title-superhot',
  'streak.title-supersuperhot',
  'streak.does-embers',
  'streak.does-weak',
  'streak.does-steady',
  'streak.does-hot',
  'streak.does-superhot',
  'streak.does-supersuperhot',
  'streak.earn',
  'streak.earn-embers',
  'streak.cool-title',
  'streak.cool-hot',
  'streak.cool-adds',
  'streak.cool-holds',
  'streak.cool-nearly',
  'streak.how-note',
  'family.hint',
  'family.unknown',
  'family.debated',
  'family.dropped',
  'family.added',
  'auto-play.pause',
  'auto-play.continue',
  'trees.hint',
  'trees.hint-one',
  'sound-changes.hint',
  'vowels.hint',
  'vowels.letter',
  'vowels.vowel-mark',
  'vowels.pick-letter',
  'vowels.pick-vowel',
  'vowels.not-on',
  'vowels.dagesh',
  'vowels.shin-dot',
  'vowels.sheva-silent',
  'vowels.modern',
  'vowels.modern-when',
  'vowels.tiberian',
  'vowels.tiberian-when',
  'vowels.groups-hint',
  'vowels.quality',
  'vowels.length',
  'vowels.long',
  'vowels.short',
  'vowels.reduced',
  'vowels.no-quality',
  'chart.placed',
  'chart.placed-none',
  'chart.done',
  'vowels.credit',
  'ra.not-pronounced',
  'ra.a-sound',
  'ra.only-meaning',
  'ra.sound',
  'ra.brand',
  'ra.brand-sound',
  'demo.play',
  'demo.replay',
] as const;

export type UiKey = (typeof UI_KEYS)[number];

export const ui = (key: UiKey): Copy => copy('ui.md', key);
