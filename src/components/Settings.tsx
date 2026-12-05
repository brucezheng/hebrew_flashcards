// Settings: a gear in the header that opens them in a dialog over whatever is
// on screen, so checking a setting mid-lesson doesn't lose your place.

import { useEffect, useRef, useState } from 'react';
import type { Settings as SettingsValues } from '../engine/storage';
import { SyncPanel } from './SyncPanel';

interface Props {
  settings: SettingsValues;
  onChange: (patch: Partial<SettingsValues>) => void;
  /** The Hebrew speech voice in use, or null if there is none. */
  voiceName: string | null;
}

function Gear() {
  return (
    <svg className="gear" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" />
    </svg>
  );
}

/** The header's gear button and the settings dialog it opens. */
export function SettingsMenu({ settings, onChange, voiceName }: Props) {
  const [open, setOpen] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const el = dialog.current;
    if (!el) return;
    if (open && !el.open) el.showModal();
    if (!open && el.open) el.close();
  }, [open]);

  // While the dialog is open, keys belong to it: the screen underneath (a lesson,
  // a study session) and the app's Esc = back don't see them. Esc still closes
  // the dialog, since that's the browser's own handling of a modal dialog.
  // It reads the dialog itself, not `open`, so the key right after Esc goes
  // through even before React has caught up.
  useEffect(() => {
    const hold = (e: KeyboardEvent) => {
      if (dialog.current?.open) e.stopPropagation();
    };
    window.addEventListener('keydown', hold, true);
    return () => window.removeEventListener('keydown', hold, true);
  }, []);

  return (
    <>
      <button
        type="button"
        className="icon-button settings-button"
        aria-label="Settings"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen(true)}
        data-testid="settings-button"
      >
        <Gear />
      </button>
      <dialog
        ref={dialog}
        className="settings-dialog"
        aria-labelledby="settings-title"
        onClose={() => setOpen(false)}
        // A click on the backdrop (the dialog element itself, outside its box) closes it.
        onClick={(e) => e.target === e.currentTarget && setOpen(false)}
        data-testid="settings"
      >
        {open && (
          <div className="settings">
            <div className="settings-head">
              <h2 id="settings-title">Settings</h2>
              <button type="button" className="icon-button" aria-label="Close" onClick={() => setOpen(false)}>
                ×
              </button>
            </div>
            <SyncPanel />
            <label>
              New cards per session
              <input
                type="number"
                min={0}
                max={200}
                value={settings.newPerSession}
                onChange={(e) => onChange({ newPerSession: Math.max(0, Number(e.target.value) || 0) })}
              />
            </label>
            <label>
              Speech rate
              <select value={settings.speechRate} onChange={(e) => onChange({ speechRate: Number(e.target.value) })}>
                <option value={0.6}>Slow</option>
                <option value={0.8}>Relaxed</option>
                <option value={1}>Normal</option>
              </select>
            </label>
            <label className="check">
              <input type="checkbox" checked={settings.autoPlay} onChange={(e) => onChange({ autoPlay: e.target.checked })} />
              Play audio automatically when a card appears
            </label>
            <p className="muted small" data-testid="voice-status">
              {voiceName
                ? `Voice: ${voiceName}`
                : 'No Hebrew speech voice found. Audio buttons are disabled except for recorded files. On macOS, add the "Carmit" voice in System Settings → Accessibility → Spoken Content.'}
            </p>
          </div>
        )}
      </dialog>
    </>
  );
}
