// A keyboard shortcut for ẖ (Het, ח), which isn't on an English keyboard, and
// the tip that teaches it.
//
// The shortcut is x: typed in an answer box, it turns into ẖ straight away.
// Nothing in the app's transliteration is written with an x (docs/TRANSLITERATION.md),
// so an x can't mean anything else, and x is the IPA letter for the sound Het
// makes in Hebrew as it's spoken today ([χ], the *ch* in *loch*). It's one key,
// with no modifier: Ctrl+H, Alt+H and the like already mean something in
// browsers and operating systems (history, menus, ˙ on a Mac).
//
// The tip says so, now and then, after an answer with Het in it, on a computer
// with a keyboard. Once it's dismissed, or the shortcut has been used, it never
// shows again on that device.

export const HET = 'ẖ';
export const HET_SHORTCUT = 'x';

/** How often the tip shows after an answer with Het in it. */
export const HET_TIP_CHANCE = 0.05;

/** Every x typed, in either case, turned into ẖ. */
export const typeHetShortcut = (text: string): string => text.replace(/x/gi, HET);

/** Whether text has the shortcut in it, to be turned into ẖ. */
export const hasHetShortcut = (text: string): boolean => /x/i.test(text);

/** Whether a transliteration (the answer, or what was typed) has Het in it. */
export const hasHet = (translit: string): boolean => translit.normalize('NFC').includes(HET);

/**
 * Whether to show the tip after an answer: one with Het in it (in the right
 * answer, or as typed), on a computer with a keyboard, unless it's been turned
 * off, and then only `HET_TIP_CHANCE` of the time. `roll` is a number in [0, 1).
 */
export function shouldShowHetTip({ het, desktop, off, roll }: { het: boolean; desktop: boolean; off: boolean; roll: number }): boolean {
  return het && desktop && !off && roll < HET_TIP_CHANCE;
}

/**
 * A computer with a mouse or trackpad, so most likely a keyboard too: a phone
 * or tablet's main pointer is a finger, which can't hover. The tip is only
 * shown here. A phone's keyboard has no x-for-ẖ habit to build: the ẖ button
 * is right above it.
 */
export const isDesktop = (): boolean => window.matchMedia?.('(hover: hover) and (pointer: fine)').matches ?? false;

/**
 * Kept on this device only, not synced: a phone never shows the tip, so it
 * has nothing to turn off. 'off' once dismissed or once the shortcut's been used.
 */
const KEY = 'hebrew-flashcards:het-tip';

export function isHetTipOff(): boolean {
  try {
    return localStorage.getItem(KEY) === 'off';
  } catch {
    return false; // storage unavailable: no way to remember, so it may show again
  }
}

export function turnOffHetTip(): void {
  try {
    localStorage.setItem(KEY, 'off');
  } catch {
    // storage unavailable: nothing to do
  }
}
