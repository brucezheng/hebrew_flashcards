// Families of letters across alphabets (src/data/letterHistory.ts): which
// letters a letter came from, which came from it, and which letter in another
// alphabet is its closest relative. The alphabet family tree uses the closest
// relative to move each letter to what it became when you switch alphabets.

import { HISTORY_LETTERS, SCRIPTS, type HistoryLetter, type ScriptId } from '../data/letterHistory';
import { alphabetChart, soundLabel } from './chart';
import type { LetterEntry } from './types';

export interface LetterHistory {
  /** Every alphabet's letters, in order. */
  scripts: Record<ScriptId, HistoryLetter[]>;
  byId: Map<string, HistoryLetter>;
}

/**
 * The letters of every alphabet, with Hebrew's names and sounds as the lessons teach
 * them (for the Hebrew of the scrolls too: it's the same alphabet, in an older hand). Paleo-Hebrew and Aramaic letters take the same names, with the sounds of
 * the Phoenician letters they came from: they were still sounded much the same way.
 * Hebrew's ב/v, כ/kh and פ/f came later, and Vav was still a w. Shin was both sh
 * and s, since the dot that tells them apart wasn't invented yet.
 */
export function letterHistory(letters: LetterEntry[]): LetterHistory {
  const taught = new Map(alphabetChart(letters).map((l) => [l.id, l]));
  const phoenician = new Map(HISTORY_LETTERS.phoenician.map((l) => [l.id, l]));
  const named = (script: 'paleo-hebrew' | 'aramaic' | 'scroll-hebrew' | 'hebrew') =>
    HISTORY_LETTERS[script].map((l) => {
      const key = l.id.slice(l.id.indexOf(':') + 1);
      const t = taught.get(key);
      if (!t) throw new Error(`No letter ${key} in the alphabet data`);
      if (script === 'hebrew' || script === 'scroll-hebrew') return { ...l, name: t.name, sound: soundLabel(t) };
      const parent = phoenician.get(l.from ?? '');
      if (!parent) throw new Error(`${l.id} doesn't come from a Phoenician letter`);
      return { ...l, name: t.name, sound: key === 'ש' ? 'sh or s' : parent.sound };
    });
  const scripts = {
    ...HISTORY_LETTERS,
    'paleo-hebrew': named('paleo-hebrew'),
    aramaic: named('aramaic'),
    'scroll-hebrew': named('scroll-hebrew'),
    hebrew: named('hebrew'),
  };
  const byId = new Map(SCRIPTS.flatMap((s) => scripts[s.id]).map((l) => [l.id, l]));
  return { scripts, byId };
}

/** The letter and the ones it came from, nearest first. */
export function ancestry(letter: HistoryLetter, byId: Map<string, HistoryLetter>): HistoryLetter[] {
  const chain = [letter];
  for (let l = letter; l.from; ) {
    const parent = byId.get(l.from);
    if (!parent) throw new Error(`${l.id} comes from ${l.from}, which isn't a letter`);
    if (chain.includes(parent)) throw new Error(`${l.id} comes from itself`);
    chain.push(parent);
    l = parent;
  }
  return chain;
}

/**
 * How closely two letters are related: the fewest steps from each up to an
 * ancestor they share (0 for the same letter, 1 for parent and child, 2 for
 * grandparent or siblings…), or null when they aren't family.
 */
export function kinship(a: HistoryLetter, b: HistoryLetter, byId: Map<string, HistoryLetter>): number | null {
  const up = ancestry(a, byId);
  const other = ancestry(b, byId);
  let best: number | null = null;
  up.forEach((l, i) => {
    const j = other.indexOf(l);
    if (j >= 0 && (best === null || i + j < best)) best = i + j;
  });
  return best;
}

/** The closest relative of `letter` among `candidates`; the earliest one when several are as close. */
export function closest(
  letter: HistoryLetter,
  candidates: HistoryLetter[],
  byId: Map<string, HistoryLetter>,
): HistoryLetter | undefined {
  let best: { l: HistoryLetter; k: number } | undefined;
  for (const l of candidates) {
    const k = kinship(letter, l, byId);
    if (k !== null && (!best || k < best.k)) best = { l, k };
  }
  return best?.l;
}

/** Whether one letter came from the other, however far back. */
export function inLine(a: HistoryLetter, b: HistoryLetter, byId: Map<string, HistoryLetter>): boolean {
  return ancestry(a, byId).includes(b) || ancestry(b, byId).includes(a);
}

export interface Relative {
  letter: HistoryLetter;
  /** It came from the letter, or the letter came from it. Otherwise it's a cousin. */
  direct: boolean;
}

/** A letter's family in each alphabet, in that alphabet's order: the letters it shares an ancestor with. */
export function family(letter: HistoryLetter, history: LetterHistory): Record<ScriptId, Relative[]> {
  const { scripts, byId } = history;
  const result = {} as Record<ScriptId, Relative[]>;
  for (const s of SCRIPTS) {
    result[s.id] = scripts[s.id]
      .filter((l) => kinship(letter, l, byId) !== null)
      .map((l) => ({ letter: l, direct: inLine(letter, l, byId) }));
  }
  return result;
}

/**
 * The family a letter belongs to, for its story in src/content/letter-history.md:
 * the Hebrew letter that came from the same Phoenician letter (א for Alpha and A),
 * or, for a letter Greek added (Chi, and X after it), that Greek letter.
 */
export function familyKey(letter: HistoryLetter, byId: Map<string, HistoryLetter>): string {
  const root = ancestry(letter, byId).at(-1)!;
  return root.id.slice(root.id.indexOf(':') + 1);
}

/**
 * The letters a row of letter trees shows, from its `letters` parameter, in the
 * order given: English letters (`demo:letter-trees?letters=AEIOU`) or Hebrew ones
 * (`letters=ו`), each tree with that letter picked. Throws on anything else, so a
 * typo in the copy fails the content tests.
 */
export function treeLetters(param: string | undefined, history: LetterHistory): HistoryLetter[] {
  const keys = Array.from(param ?? '').filter((c) => c.trim());
  return keys.map((key) => {
    const letter = history.byId.get(`english:${key.toUpperCase()}`) ?? history.byId.get(`hebrew:${key}`);
    if (!letter) {
      throw new Error(`No letter tree for ${key}: give an English letter, or one of the 22 Hebrew letters (final forms have no tree of their own)`);
    }
    return letter;
  });
}
