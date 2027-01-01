// Leaving a round of the reader part-way through: it asks first, since a round is
// only saved once it's finished. Keeping on is the easy way out of it: its main
// button, Enter, Esc and a click outside all do that.

import { useEffect, useLayoutEffect, useRef, type MouseEvent } from 'react';
import { countWord } from '../../copy/numbers';
import { SnappedTarget } from '../PracticeTarget';
import { say } from './parts';

/** `place`: the round's verses, "Genesis 1:16–1:20". `verses`: how many there are. */
export function LeaveRound({ place, verses, onStay, onExit }: { place: string; verses: number; onStay: () => void; onExit: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const stay = useRef<HTMLButtonElement>(null);
  /** Whether the press now ending started outside, so a drag out of the box doesn't close it. */
  const pressedOutside = useRef(false);

  useLayoutEffect(() => {
    const el = dialog.current;
    if (!el) return;
    if (!el.open) el.showModal();
    stay.current?.focus({ preventScroll: true });
    return () => {
      if (el.open) el.close();
    };
  }, []);

  // Keys are its own while it's open: the round under it doesn't see them.
  useEffect(() => {
    const hold = (e: globalThis.KeyboardEvent) => {
      if (dialog.current?.open) e.stopPropagation();
    };
    window.addEventListener('keydown', hold, true);
    window.addEventListener('keyup', hold, true);
    return () => {
      window.removeEventListener('keydown', hold, true);
      window.removeEventListener('keyup', hold, true);
    };
  }, []);

  /** Closed here first, so the cursor can go back to the box. */
  const close = (then: () => void) => {
    if (dialog.current?.open) dialog.current.close();
    then();
  };
  const outside = (e: MouseEvent<HTMLDialogElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    return e.target === e.currentTarget && (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom);
  };

  return (
    <dialog
      ref={dialog}
      className="reader-leave"
      aria-labelledby="reader-leave-title"
      aria-describedby="reader-leave-text"
      data-testid="reader-leave"
      onCancel={(e) => {
        e.preventDefault();
        close(onStay);
      }}
      onPointerDown={(e) => (pressedOutside.current = outside(e))}
      onClick={(e) => {
        if (pressedOutside.current && outside(e)) close(onStay);
        pressedOutside.current = false;
      }}
    >
      <SnappedTarget />
      <h2 id="reader-leave-title">{say('reader.leave-title')}</h2>
      <p id="reader-leave-text">
        {say(verses === 1 ? 'reader.leave-text-one' : verses === 2 ? 'reader.leave-text-two' : 'reader.leave-text', { ref: place, n: countWord(verses) })}
      </p>
      <button ref={stay} type="button" className="primary wide" data-testid="reader-leave-stay" onClick={() => close(onStay)}>
        {say('reader.leave-stay')} <kbd>Enter</kbd>
      </button>
      <button type="button" className="reader-leave-exit" data-testid="reader-leave-exit" onClick={() => close(onExit)}>
        {say('reader.leave-exit')}
      </button>
    </dialog>
  );
}
