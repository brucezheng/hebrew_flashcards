import { describe, expect, it } from 'vitest';
import { letters, vowels } from '../data/alphabet';
import { TRANSLIT_SOUNDS } from './translit';
import { parseCopyDoc } from './format';

// Checks the copy against docs/FORMATTING.md: Hebrew as is, transliteration in
// `backticks`, sounds and English words as words in *italics*, meanings in
// "double quotes", and a word with all three as  יום `yom` "day".

const files = import.meta.glob<string>('../content/**/*.md', { query: '?raw', import: 'default', eager: true });

/** Files whose intro is a note for whoever edits them, not text the learner sees. */
const authorIntro = (file: string) => !/\/(lessons|sections)\//.test(file);

const HE = '[\\u05D0-\\u05EA][\\u0591-\\u05EA\\u05F3\\u05F4\\u05BE]*';
// A word of two letters or more, so "*k* is כ, *b* is ב" doesn't read as כ with its transliteration.
const WORD = '[\\u05D0-\\u05EA][\\u0591-\\u05C7]*[\\u05D0-\\u05EA][\\u0591-\\u05EA\\u05BE]*';
// English words that can come between a Hebrew word and its meaning: טוב means "good".
const ENGLISH = 'means|meant|meaning|is|was|for|as|says|said|or|and|reads|spells|like|often|usually|also';
const NAMES = [...new Set(letters.map((l) => l.name.replace(/^Final /, '')))].join('|');

const RULES: { rule: string; pattern: RegExp }[] = [
  { rule: 'Transliteration goes in backticks, not italics: יום `yom`', pattern: new RegExp(`(?:${HE}|${WORD},) \\*[^*\\s][^*]*\\*`, 'g') },
  { rule: 'Transliteration goes in backticks, not parentheses: יום `yom`', pattern: new RegExp(`${HE},? \\((?![\\u05D0-\\u05EA])[a-zA-Z'ẖ][^)]*\\)`, 'g') },
  { rule: 'Transliteration goes in backticks: מלך `melekh` "king"', pattern: new RegExp(`${HE} (?!(?:${ENGLISH})\\b)[a-zẖ'][a-zẖ']* "`, 'g') },
  { rule: 'No comma between a word, its transliteration and its meaning: יום `yom` "day"', pattern: new RegExp(`${HE}, \`|\`[^\`]+\`, "`, 'g') },
  { rule: 'Name a letter first, then the letter in parentheses: Bet (ב)', pattern: new RegExp(`(?<![\\u0591-\\u05EA])[\\u05D0-\\u05EA][\\u0591-\\u05C7]* \\(?(?:${NAMES})\\b`, 'g') },
  { rule: "Letter names aren't bold: Bet (ב)", pattern: new RegExp(`\\*\\*(?:${NAMES})(?: \\([^)]*\\))?\\*\\*`, 'g') },
  { rule: 'A sound or an English letter goes in italics, not quotes: *k*', pattern: /"[a-z]"/g },
  { rule: 'Use straight double quotes for a meaning: "day"', pattern: /[“”]/g },
];

/** The text a learner reads in a file: no image descriptions or link addresses. */
function visibleText(file: string, src: string): string {
  const doc = parseCopyDoc(src);
  const parts = [...(authorIntro(file) ? [] : [doc.intro]), ...doc.sections.map((s) => s.body)];
  return parts
    .join('\n')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\]\([^)]*\)/g, ']');
}

const problemsIn = (text: string) => RULES.filter(({ pattern }) => text.match(pattern)).map(({ rule }) => rule);

describe('copy formatting (docs/FORMATTING.md)', () => {
  it('catches the usual slips, and lets the convention through', () => {
    for (const bad of [
      'like יום, *yom*, "day".',
      'בן *ben* "son"',
      'ברוכים הבאים (berukhim haba\'im)',
      'as in מֶלֶךְ melekh "king"',
      'like יום `yom`, "day"',
      'a letter: ב Bet',
      'On to **Vav (ו)**.',
      'S makes a "z" sound',
      'it means “day”',
    ]) {
      expect(problemsIn(bad), bad).not.toEqual([]);
    }
    for (const good of [
      'like יום `yom` "day".',
      'Bet (ב) makes a *b* or a *v* sound, so `b` and `v` are both right.',
      'the *k* in *knight*: *k* is כ, *b* is ב',
      'The plural הַגּוֹיִם often means "the nations".',
      'טוב means "good", and ו is "and".',
    ]) {
      expect(problemsIn(good), good).toEqual([]);
    }
  });

  it('boxes every sound a letter or vowel is transliterated as', () => {
    const sounds = [...letters.flatMap((l) => [l.translit, ...(l.taught?.also ?? []), ...(l.taught ? [l.taught.translit] : [])]), ...vowels.map((v) => v.translit)];
    expect(sounds.filter((s) => s && !s.includes(' ') && !TRANSLIT_SOUNDS.has(s.normalize('NFC')))).toEqual([]);
  });

  it('follows the convention for Hebrew, transliteration, sounds and meanings', () => {
    const problems: string[] = [];
    for (const [path, src] of Object.entries(files)) {
      const file = path.replace('../content/', '');
      const text = visibleText(path, src);
      for (const { rule, pattern } of RULES) {
        for (const m of text.matchAll(pattern)) problems.push(`${file}: ${rule}. Found: ${m[0]}`);
      }
    }
    expect(problems).toEqual([]);
  });
});
