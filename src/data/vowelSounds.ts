// How each vowel mark sounds, in two pronunciations, for the Vowel Marks
// lesson's chart (`demo:vowel-chart`):
//
// - Modern: Israeli Hebrew, which the app's transliteration follows. Five
//   vowels: a, e, i, o, u. Its e is the mid one, between close-mid and
//   open-mid; its o plays the close-mid recording. Vocal Sheva is a quick e
//   [ĕ], the way the Sheva lesson teaches it; the hataf vowels are full ones.
// - Tiberian: the Masoretes' own, as reconstructed by Geoffrey Khan (The
//   Tiberian Pronunciation Tradition of Biblical Hebrew, 2020). Seven vowel
//   qualities, so Kamats [ɔ] and Patah [a] differ, and so do Tsere [e] and
//   Seggol [ɛ]. Vocal Sheva was said like a quick Patah [ă].
//
// Each sound plays a recording of the vowel on its own, from Wikimedia Commons
// (the ones Wikipedia's IPA articles use), in public/audio/vowels/ as mp3.
// They're CC BY-SA 3.0, so the chart credits them (`vowels.credit` in ui.md).

export type Pronunciation = 'modern' | 'tiberian';

export const PRONUNCIATIONS: Pronunciation[] = ['modern', 'tiberian'];

const isPronunciation = (p: string): p is Pronunciation => (PRONUNCIATIONS as string[]).includes(p);

/**
 * Which pronunciation each step of the chart shows, from the demo's
 * `pronunciation` parameter: one per step, separated by commas
 * (`tiberian,tiberian,modern`). Steps past the end of the list keep the last
 * one; with none given, it's Modern. Throws on a name it doesn't know, which the
 * content tests catch.
 */
export function stepPronunciations(param: string | undefined, count: number): Pronunciation[] {
  const given = (param ?? '')
    .split(',')
    .map((p) => p.trim().toLowerCase())
    .filter(Boolean);
  for (const p of given) if (!isPronunciation(p)) throw new Error(`Unknown pronunciation "${p}"`);
  const list = given as Pronunciation[];
  return Array.from({ length: Math.max(1, count) }, (_, i) => list[Math.min(i, list.length - 1)] ?? 'modern');
}

export interface VowelRecording {
  /** In public/audio/. */
  file: string;
  /** Its page on Wikimedia Commons. */
  source: string;
  author: string;
}

const commons = (name: string) => `https://commons.wikimedia.org/wiki/File:${name}.ogg`;

export const VOWEL_RECORDINGS = {
  openFront: { file: 'vowels/open-front-unrounded.mp3', source: commons('Open_front_unrounded_vowel'), author: 'Denelson83' },
  closeMidFront: { file: 'vowels/close-mid-front-unrounded.mp3', source: commons('Close-mid_front_unrounded_vowel'), author: 'Denelson83' },
  midFront: { file: 'vowels/mid-front-unrounded.mp3', source: commons('Mid_front_unrounded_vowel'), author: 'TFighterPilot' },
  openMidFront: { file: 'vowels/open-mid-front-unrounded.mp3', source: commons('Open-mid_front_unrounded_vowel'), author: 'Denelson83' },
  closeFront: { file: 'vowels/close-front-unrounded.mp3', source: commons('Close_front_unrounded_vowel'), author: 'Denelson83' },
  closeMidBack: { file: 'vowels/close-mid-back-rounded.mp3', source: commons('Close-mid_back_rounded_vowel'), author: 'Denelson83' },
  openMidBack: { file: 'vowels/open-mid-back-rounded.mp3', source: commons('Open-mid_back_rounded_vowel'), author: 'Denelson83' },
  closeBack: { file: 'vowels/close-back-rounded.mp3', source: commons('Close_back_rounded_vowel'), author: 'Denelson83' },
  // The same recordings cut to about 0.15 seconds, faded out, for the
  // extra-short vowels: Sheva and the Tiberian hataf vowels. Modern Sheva's
  // quick e is cut from the middle of its recording (from 0.27 seconds), where
  // the vowel is steady.
  midFrontShort: { file: 'vowels/mid-front-unrounded-short.mp3', source: commons('Mid_front_unrounded_vowel'), author: 'TFighterPilot' },
  openFrontShort: { file: 'vowels/open-front-unrounded-short.mp3', source: commons('Open_front_unrounded_vowel'), author: 'Denelson83' },
  openMidFrontShort: { file: 'vowels/open-mid-front-unrounded-short.mp3', source: commons('Open-mid_front_unrounded_vowel'), author: 'Denelson83' },
  openMidBackShort: { file: 'vowels/open-mid-back-rounded-short.mp3', source: commons('Open-mid_back_rounded_vowel'), author: 'Denelson83' },
} satisfies Record<string, VowelRecording>;

export type RecordingId = keyof typeof VOWEL_RECORDINGS;

export interface VowelSound {
  /** How it sounds, in IPA. */
  ipa: string;
  recording: RecordingId;
}

/** Each vowel mark's sound (by its name in alphabet.ts), in each pronunciation. */
export const VOWEL_SOUNDS: Record<Pronunciation, Record<string, VowelSound>> = {
  modern: {
    Kamats: { ipa: 'a', recording: 'openFront' },
    Patah: { ipa: 'a', recording: 'openFront' },
    Tsere: { ipa: 'e', recording: 'midFront' },
    Seggol: { ipa: 'e', recording: 'midFront' },
    Hirik: { ipa: 'i', recording: 'closeFront' },
    Holam: { ipa: 'o', recording: 'closeMidBack' },
    Kubbuts: { ipa: 'u', recording: 'closeBack' },
    Sheva: { ipa: 'ĕ', recording: 'midFrontShort' },
    'Hataf patah': { ipa: 'a', recording: 'openFront' },
    'Hataf seggol': { ipa: 'e', recording: 'midFront' },
    'Hataf kamats': { ipa: 'o', recording: 'closeMidBack' },
  },
  tiberian: {
    Kamats: { ipa: 'ɔ', recording: 'openMidBack' },
    Patah: { ipa: 'a', recording: 'openFront' },
    Tsere: { ipa: 'e', recording: 'midFront' },
    Seggol: { ipa: 'ɛ', recording: 'openMidFront' },
    Hirik: { ipa: 'i', recording: 'closeFront' },
    Holam: { ipa: 'o', recording: 'closeMidBack' },
    Kubbuts: { ipa: 'u', recording: 'closeBack' },
    Sheva: { ipa: 'ă', recording: 'openFrontShort' },
    'Hataf patah': { ipa: 'ă', recording: 'openFrontShort' },
    'Hataf seggol': { ipa: 'ɛ̆', recording: 'openMidFrontShort' },
    'Hataf kamats': { ipa: 'ɔ̆', recording: 'openMidBackShort' },
  },
};

/** What the speaker plays a vowel's recording by (see `speaker.addSounds`). */
export const soundKey = (pronunciation: Pronunciation, vowel: string) => `vowel:${pronunciation}:${vowel}`;

/** Every vowel's recording, by its sound key, for `speaker.addSounds`. */
export function vowelSoundFiles(): Record<string, string> {
  const files: Record<string, string> = {};
  for (const id of PRONUNCIATIONS)
    for (const [vowel, { recording }] of Object.entries(VOWEL_SOUNDS[id])) files[soundKey(id, vowel)] = VOWEL_RECORDINGS[recording].file;
  return files;
}
