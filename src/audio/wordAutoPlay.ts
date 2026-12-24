// Whether Sight Reading Syllables plays each word once it's answered. On unless
// it's turned off, with the switch on the practice's intro or the button under a word.
//
// Kept on this device only, not synced: whether sound is welcome depends on where
// you are, like a phone on a train, not on whose account it is.

const KEY = 'hebrew-flashcards:word-auto-play';

/** The setting when storage won't keep it (blocked or full): it lasts until the page is closed. */
let unsaved: boolean | null = null;

export function isWordAutoPlayOn(): boolean {
  if (unsaved !== null) return unsaved;
  try {
    return localStorage.getItem(KEY) !== 'off';
  } catch {
    return true;
  }
}

export function setWordAutoPlay(on: boolean): void {
  try {
    if (on) localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, 'off');
    unsaved = null;
  } catch {
    unsaved = on;
  }
}
