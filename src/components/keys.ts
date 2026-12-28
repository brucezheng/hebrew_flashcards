// What a key press landed on, for screens that take keys of their own.

/** A text box, select or editable element: a key typed there is text, not a shortcut. */
export function isTypingTarget(target: EventTarget | null): boolean {
  return target instanceof HTMLElement && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName));
}

/**
 * A button reached with the keyboard. One clicked keeps focus too, but not
 * :focus-visible, so Enter after a click still does what Enter does on the page.
 */
export const isTabbedButton = (target: EventTarget | null) => target instanceof HTMLButtonElement && target.matches(':focus-visible');
