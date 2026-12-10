// The `letter-sounds` demo's words (src/data/letterSounds.ts): what each step
// shows, which sound became which between two of them, and a check that a word
// is written right.
//
// The steps: the word in letters only; each letter's sound, as it was at first;
// then the word as it was said at each point in time, the vowels no letter writes
// included.
//
// A sound a letter writes is the same sound at every step, whatever it turns into
// (ו's w became o), so it's known by its letter. A vowel no letter writes is
// known by the letter before it, so it stays itself when a vowel before it drops
// out. One that drops out merged into the sound next to it that changed: the one
// after it first, the way the a of yawm went into the w (aw became o), else the
// one before it, the way the e of wevekhol went into the w (we became u).
// Otherwise it merges into the sound after it, or at the end of a word it just
// falls away. Going back the other way, it splits back out of that sound.

/** One sound of a word as it's said: what it's written as, and the letter that writes it (its index, in reading order), or null for a vowel no letter writes. */
export type LetterSound = readonly [text: string, letter: number | null];

export interface LetterSoundsStage {
  id: string;
  /** How the word was said then, left to right. */
  sounds: readonly LetterSound[];
}

export interface LetterSoundsWord {
  id: string;
  /** The word as written, unpointed (one character a letter): the same letters at every point in time. */
  spelling: string;
  /** The letter whose sound changed (its index, in reading order): it, its arrow and its sound are red. */
  red: number;
  /** What it means, under it. */
  gloss: string;
  stages: readonly LetterSoundsStage[];
}

/** How many steps a word has: its letters, their sounds, then one for each point in time. */
export const letterSoundsSteps = (word: LetterSoundsWord): number => word.stages.length + 2;

/** The sounds a step shows: none yet (it hides them), the first time's letters' sounds, then each time's. */
export function soundsAtStep(word: LetterSoundsWord, step: number): readonly LetterSound[] {
  if (step < 2) return word.stages[0].sounds.filter(([, letter]) => letter !== null);
  return word.stages[Math.min(step - 2, word.stages.length - 1)].sounds;
}

/** A sound with the id it keeps from one step to the next. */
export interface PlacedSound {
  id: string;
  text: string;
  letter: number | null;
}

/**
 * A stage's sounds, each with its id: `l1` for the sound ו (letter 1) writes,
 * `v0` for a vowel no letter writes straight after letter 0's sound (`vs` at the
 * start of the word, and `v0-2` for a second one in a row).
 */
export function placeSounds(sounds: readonly LetterSound[]): PlacedSound[] {
  let after = 's';
  let inARow = 0;
  return sounds.map(([text, letter]) => {
    if (letter !== null) {
      after = String(letter);
      inARow = 0;
      return { id: `l${letter}`, text, letter };
    }
    inARow++;
    return { id: inARow === 1 ? `v${after}` : `v${after}-${inARow}`, text, letter };
  });
}

export interface LetterSoundsShift {
  /** In both: `changed` when it's written differently now (w, then o). */
  kept: { id: string; changed: boolean }[];
  /** Only in the new one, and the sound it splits out of, if any. */
  added: { id: string; from?: string }[];
  /** Only in the old one, and the sound it merges into, if any. */
  dropped: { id: string; into?: string }[];
}

/** What happens to each sound going from one stage of a word to another. */
export function shift(before: readonly LetterSound[], after: readonly LetterSound[]): LetterSoundsShift {
  const then = placeSounds(before);
  const now = placeSounds(after);
  const thenById = new Map(then.map((s) => [s.id, s]));
  const nowIds = new Set(now.map((s) => s.id));
  const kept = now.filter((s) => thenById.has(s.id)).map((s) => ({ id: s.id, changed: thenById.get(s.id)!.text !== s.text }));
  const changed = new Set(kept.filter((s) => s.changed).map((s) => s.id));
  /** The sound that the one at `i` in `list` merges into or splits out of: a changed one right next to it, after it first, else the first one after it that's in both stages. */
  const partner = (list: PlacedSound[], i: number) =>
    [list[i + 1], list[i - 1]].find((s) => s && changed.has(s.id))?.id ?? list.slice(i + 1).find((s) => thenById.has(s.id) && nowIds.has(s.id))?.id;
  return {
    kept,
    added: now.flatMap((s, i) => (thenById.has(s.id) ? [] : [{ id: s.id, from: partner(now, i) }])),
    dropped: then.flatMap((s, i) => (nowIds.has(s.id) ? [] : [{ id: s.id, into: partner(then, i) }])),
  };
}

/** What's wrong with a word, if anything: each letter needs exactly one sound at every point in time, so each has one arrow. */
export function checkLetterSounds(word: LetterSoundsWord): string[] {
  const count = Array.from(word.spelling).length;
  const problems: string[] = [];
  if (!Number.isInteger(word.red) || word.red < 0 || word.red >= count) problems.push(`red is ${word.red}, but ${word.spelling} has letters 0–${count - 1}`);
  if (word.stages.length < 2) problems.push('it needs at least two points in time, to show the change');
  for (const stage of word.stages) {
    const letters = stage.sounds.flatMap(([, letter]) => (letter === null ? [] : [letter]));
    for (let i = 0; i < count; i++) {
      const n = letters.filter((l) => l === i).length;
      if (n !== 1) problems.push(`${stage.id}: letter ${i} has ${n} sounds, not 1`);
    }
    for (const l of letters) if (!Number.isInteger(l) || l < 0 || l >= count) problems.push(`${stage.id}: no letter ${l} in ${word.spelling}`);
    for (const [text] of stage.sounds) if (!text) problems.push(`${stage.id}: a sound with no text`);
  }
  return problems;
}
