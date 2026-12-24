// Whether Sight Reading Syllables plays each word once it's answered. On unless
// it's turned off, with the switch on the practice's intro or the button under a word.
//
// Kept on this device only, not synced: whether sound is welcome depends on where
// you are, like a phone on a train, not on whose account it is.

const KEY = 'hebrew-flashcards:word-auto-play';

export function isWordAutoPlayOn(): boolean {
  try {
    return localStorage.getItem(KEY) !== 'off';
  } catch {
    return true; // storage unavailable: no way to remember, so it's back on next time
  }
}

export function setWordAutoPlay(on: boolean): void {
  try {
    if (on) localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, 'off');
  } catch {
    // storage unavailable: it still changes until the page is closed
  }
}
