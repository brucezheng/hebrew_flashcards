// A word's sounds through history, for the `sound-changes` demo. Each point in
// time spells the word's pronunciation as a row of sounds. A sound keeps its `id`
// from one point to the next, even as it changes (Latin a, then ɛ, ɛː, eː and iː
// in "reason"), so the demo can show each sound turning into what it became,
// moving when the sounds around it come and go, and dropping out or appearing.

export interface Sound {
  /** The same from one point in time to the next, for the sound and what it became. Unique within a stage. */
  id: string;
  /** How it's written in IPA: a letter, with ː when it's long. The stress mark ˈ is a sound of its own. */
  ipa: string;
  /** Sounds from earlier stages that merged into this one (the i of Old French ɛi into ɛː). */
  merges?: string[];
  /** A new sound that split off from this earlier one (the i of knight's əi, out of iː). */
  splitFrom?: string;
  /** The stress mark moved to another syllable here. */
  moved?: boolean;
}

export interface SoundStage {
  /** Also the copy section of its note: `## <word>: <id>` in src/content/sound-changes.md. */
  id: string;
  /** The language or time, as the timeline shows it ("Old French"). */
  era: string;
  /** When, roughly ("c. 1100"). Empty for none. */
  date: string;
  spelling: string;
  sounds: Sound[];
  /** The pronunciation in English spelling, for people who don't read IPA ("REE-zn"). */
  soundsLike: string;
}

export interface WordHistory {
  /** The demo's `word` parameter. */
  id: string;
  stages: SoundStage[];
}

/** The stress mark, a sound of its own so it can move. */
export const STRESS = 'ˈ';

/** A stage's pronunciation as IPA, in brackets: [ˈriːzən]. */
export const ipaText = (stage: SoundStage) => `[${stage.sounds.map((s) => s.ipa).join('')}]`;

/**
 * The symbols that make up a sound's IPA, each looked up on its own in
 * src/content/ipa.md: oː is o, then the length mark ː.
 */
export const symbolKeys = (ipa: string): string[] => [...new Set([...ipa.normalize('NFC')])];

/** How a sound differs from the stage before it, if it does. */
export type Change = 'changed' | 'added' | 'moved';

/** How `sound` differs from what it was at `previous` (the stage before), or undefined if it's the same. */
export function changeSince(previous: SoundStage | undefined, sound: Sound): Change | undefined {
  if (!previous) return undefined;
  const before = previous.sounds.find((s) => s.id === sound.id);
  if (!before) return 'added';
  if (before.ipa !== sound.ipa) return 'changed';
  return sound.moved ? 'moved' : undefined;
}

/** Going from one stage to another (not necessarily the next one): what each sound does. */
export interface Transition {
  /** In both: moves from where it was, changing if `changed`. */
  kept: { id: string; changed: boolean }[];
  /** Only in the new stage: appears, out of `from` when it split off from that sound. */
  added: { id: string; from?: string }[];
  /** Only in the old stage: drops out, into `into` when it merged with that sound. */
  dropped: { id: string; into?: string }[];
}

export function transition(word: WordHistory, from: number, to: number): Transition {
  const before = word.stages[from].sounds;
  const after = word.stages[to].sounds;
  const beforeIds = new Set(before.map((s) => s.id));
  const afterIds = new Set(after.map((s) => s.id));
  // Each sound that merged into another, or split off from one, with that other
  // sound, from anywhere in the word's history: so a jump across several stages
  // still shows a sound joining or splitting off the right one, whichever way
  // the jump goes (going back, a merge splits and a split merges).
  const joined = new Map<string, string>();
  for (const stage of word.stages) {
    for (const s of stage.sounds) {
      for (const m of s.merges ?? []) joined.set(m, s.id);
      if (s.splitFrom) joined.set(s.id, s.splitFrom);
    }
  }
  const partner = (id: string, present: Set<string>) => {
    const other = joined.get(id);
    return other && present.has(other) ? other : undefined;
  };
  return {
    kept: after.filter((s) => beforeIds.has(s.id)).map((s) => ({ id: s.id, changed: before.find((b) => b.id === s.id)!.ipa !== s.ipa })),
    added: after.filter((s) => !beforeIds.has(s.id)).map((s) => ({ id: s.id, from: partner(s.id, beforeIds) })),
    dropped: before.filter((s) => !afterIds.has(s.id)).map((s) => ({ id: s.id, into: partner(s.id, afterIds) })),
  };
}

/** Throws if the history can't be shown: a stage with no sounds, or a sound id twice in one stage, or two stages with the same id. */
export function checkHistory(word: WordHistory): void {
  if (!word.stages.length) throw new Error(`Sound history "${word.id}" has no stages`);
  const stageIds = new Set<string>();
  for (const stage of word.stages) {
    const where = `Sound history "${word.id}", stage "${stage.id}"`;
    if (stageIds.has(stage.id)) throw new Error(`${where} is there twice`);
    stageIds.add(stage.id);
    if (!stage.sounds.length) throw new Error(`${where} has no sounds`);
    const ids = new Set<string>();
    for (const s of stage.sounds) {
      if (ids.has(s.id)) throw new Error(`${where} has the sound "${s.id}" twice`);
      ids.add(s.id);
      if (!s.ipa) throw new Error(`${where}: the sound "${s.id}" has no IPA`);
    }
  }
}

/**
 * The time a key on the timeline moves to from `index`, or undefined for a key
 * that doesn't move. Up and Left go back, Down and Right forward; it stops at
 * either end.
 */
export function keyTarget(key: string, index: number, count: number): number | undefined {
  switch (key) {
    case 'ArrowUp':
    case 'ArrowLeft':
      return Math.max(index - 1, 0);
    case 'ArrowDown':
    case 'ArrowRight':
      return Math.min(index + 1, count - 1);
    case 'Home':
      return 0;
    case 'End':
      return count - 1;
    default:
      return undefined;
  }
}
