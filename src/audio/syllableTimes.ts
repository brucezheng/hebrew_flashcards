// When each syllable of a recorded word starts, to light it up as it's said. The
// times are in src/data/syllableTimes.json, which scripts/syllable-times.py writes
// from the recordings.

import times from '../data/syllableTimes.json';
import { nfc } from '../engine/hebrew';

/** By pointed word (NFC): the second each syllable starts, in reading order. */
export const SYLLABLE_TIMES = new Map(Object.entries(times as Record<string, number[]>).map(([word, starts]) => [nfc(word), starts]));

/** Seconds to move on early, so a syllable has faded in by the time it's heard. */
const AHEAD = 0.04;

/** Which syllable of a word is being said this far into its recording, or null if its times aren't known. */
export function syllableAt(word: string, seconds: number): number | null {
  const starts = SYLLABLE_TIMES.get(nfc(word));
  if (!starts) return null;
  // From the start, it's on the first one, though a moment of silence comes before it.
  return Math.max(0, starts.filter((start) => start <= seconds + AHEAD).length - 1);
}
