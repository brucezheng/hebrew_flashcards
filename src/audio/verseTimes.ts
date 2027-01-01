// Saying a whole verse of Reading Practice: Genesis 1 from its own recording, each
// word lit (and its English) as it's said. When each word starts is in
// src/data/verseTimes.json, which scripts/syllable-times.py writes from the recordings.

import times from '../data/verseTimes.json';
import { nfc } from '../engine/hebrew';
import { verseText, type Phrase } from '../engine/phraseReading';
import { speaker } from './speaker';

/** By verse as written (verseText, NFC): the second each word starts, in reading order. */
const VERSE_TIMES = new Map(Object.entries(times as Record<string, number[]>).map(([verse, starts]) => [nfc(verse), starts]));

/** Seconds to move on early, so a word is lit by the time it's heard. */
const AHEAD = 0.04;

/** Which word of a verse is being said this far into its recording, or null if its times aren't known. */
export function verseWordAt(verse: string, seconds: number): number | null {
  const starts = VERSE_TIMES.get(nfc(verse));
  if (!starts) return null;
  return Math.max(0, starts.filter((start) => start <= seconds + AHEAD).length - 1);
}

/** The pause between two words of a verse said one after another, when it has no recording of its own. */
const WORD_GAP_MS = 150;

/**
 * Say a verse start to end, `onWord` getting the index of the word being said, then null once it's over: its
 * own recording, read as one, if it has one and its word times are known, or else its words one after another.
 * A recording that won't play (offline, say) leaves the rest of the verse to the device's voice, also a word at a
 * time, so what's lit keeps up; with no voice, or nothing to say any of it with, there's only the null.
 * `from`: the word to start at, to carry on after a pause.
 */
export function sayVerse(verse: Phrase, onWord: (index: number | null) => void, from = 0): void {
  const text = verseText(verse);
  const starts = VERSE_TIMES.get(nfc(text));
  if (!speaker.hasFile(text) || !starts) return sayWords(verse, onWord, from);
  let word = from;
  speaker.speakTimed(
    text,
    (seconds) => {
      if (seconds === null) return onWord(null);
      word = verseWordAt(text, seconds) ?? word;
      onWord(word);
    },
    // Its words' own recordings would fail as it did: with no voice to say them instead, they'd only flash by.
    () => (speaker.hasVoice ? sayWords(verse, onWord, word) : onWord(null)),
    // From its first word there may be a moment before it, which is part of the recording.
    from === 0 ? 0 : starts[from],
  );
}

/** A verse's words one after another, from one of them on. */
function sayWords(verse: Phrase, onWord: (index: number | null) => void, from: number): void {
  const playable = verse.words.map((w, i) => ({ i, text: w.item.word })).filter((w) => w.i >= from && speaker.canPlay(w.text));
  if (playable.length === 0) return onWord(null);
  speaker.speakEach(
    playable.map((w) => w.text),
    (step) => onWord(step === null ? null : playable[step].i),
    WORD_GAP_MS,
  );
}
