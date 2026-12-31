// What says the Bible reader is new, once it opens: a dot on the Practice tab
// until Practice is next opened (now and then with a tooltip under it), and an
// alert on Practice and on a section, until Got it is tapped on either. A section
// also says its verses can be tapped, until one has been.

/** Kept on this device only, not synced: 'off' once Got it has been tapped. Both alerts go with it. */
const ALERT_KEY = 'hebrew-flashcards:reader-alert';
/** Kept on this device only, not synced: 'off' once Practice has been opened with the reader on it. */
const DOT_KEY = 'hebrew-flashcards:reader-dot';
/** Kept on this device only, not synced: 'off' once a verse has been tapped. */
const TAP_HINT_KEY = 'hebrew-flashcards:reader-tap-hint';

/** While the dot is on, how often opening a page shows the tooltip too. */
const TOOLTIP_CHANCE = 0.2;

function isOff(key: string): boolean {
  try {
    return localStorage.getItem(key) === 'off';
  } catch {
    return false; // storage unavailable: no way to remember, so it may show again
  }
}

function turnOff(key: string): void {
  try {
    localStorage.setItem(key, 'off');
  } catch {
    // storage unavailable: nothing to do
  }
}

export const isReaderAlertOff = () => isOff(ALERT_KEY);
export const turnOffReaderAlert = () => turnOff(ALERT_KEY);
export const isReaderDotOff = () => isOff(DOT_KEY);
export const turnOffReaderDot = () => turnOff(DOT_KEY);
export const isTapHintOff = () => isOff(TAP_HINT_KEY);
export const turnOffTapHint = () => turnOff(TAP_HINT_KEY);

/** Whether this page shows the tooltip. Asked once each time a page opens. */
export const rollTooltip = (random: () => number = Math.random): boolean => random() < TOOLTIP_CHANCE;
