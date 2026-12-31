// Settings: a gear in the header that opens them in a dialog over whatever is
// on screen, so checking a setting mid-lesson doesn't lose your place. Opening
// it adds a history entry at the same address, so Back closes it, as it
// closes what's on top on a phone, and Forward opens it again.

import { useEffect, useRef, useState, type MouseEvent } from 'react';
import type { Settings as SettingsValues } from '../engine/storage';
import { speaker, type SpeechLogEntry } from '../audio/speaker';
import { cloud } from '../cloud/cloud';
import { useCloudStatus, useStreakEmails } from '../cloud/useCloud';
import { ui, type UiKey } from '../copy/content';
import { entryState, goBack, whenSettled, type EntryState } from '../router/router';
import { SyncPanel } from './SyncPanel';

interface Props {
  settings: SettingsValues;
  onChange: (patch: Partial<SettingsValues>) => void;
  /** The Hebrew speech voice in use, or null if there is none. */
  voiceName: string | null;
  /** True once the search for a Hebrew voice is over and found none. */
  noVoice: boolean;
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
export function SettingsMenu({ settings, onChange, voiceName, noVoice }: Props) {
  // Its history entry is the dialog: reloaded there, it's open again.
  const [open, setOpen] = useState(() => !!entryState().settings);
  const dialog = useRef<HTMLDialogElement>(null);
  const gear = useRef<HTMLButtonElement>(null);
  // Where focus was before the gear was clicked (an answer box, say), to put it back on close.
  const returnFocus = useRef<HTMLElement | null>(null);
  // Whether the press now ending started on the backdrop, so a drag out of the box doesn't close it.
  const pressOnBackdrop = useRef(false);

  useEffect(() => {
    const el = dialog.current;
    if (!el) return;
    if (open && !el.open) el.showModal();
    if (!open && el.open) el.close();
  }, [open]);

  // Leaving the dialog's history entry closes it, however that happened (Back,
  // usually), and coming back to it (Forward) opens it again.
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
    const onPop = () => {
      const here = !!entryState().settings;
      if (dialog.current?.open && !here) close();
      if (!dialog.current?.open && here) show();
    };
    window.addEventListener('popstate', onPop);
    return () => {
      mounted.current = false;
      window.removeEventListener('popstate', onPop);
      // Gone while open (signing out from it brings up the sign-in screen): take its entry away too.
      // A tick later, since development mode unmounts and mounts it again at once.
      setTimeout(() => {
        if (!mounted.current && entryState().settings) goBack();
      }, 0);
    };
  }, []);

  // While the dialog is open, keys belong to it: the screen underneath (a lesson,
  // a practice) and the app's Esc = back don't see them, pressed or
  // released (a session cancels Space's release, which would stop Space pressing
  // a button here). Esc still closes the dialog, since that's the browser's own
  // handling of a modal dialog. It reads the dialog itself, not `open`, so the
  // key right after Esc goes through even before React has caught up.
  useEffect(() => {
    const hold = (e: KeyboardEvent) => {
      if (dialog.current?.open) e.stopPropagation();
    };
    window.addEventListener('keydown', hold, true);
    window.addEventListener('keyup', hold, true);
    return () => {
      window.removeEventListener('keydown', hold, true);
      window.removeEventListener('keyup', hold, true);
    };
  }, []);

  const show = () => {
    // Opened from the keyboard, focus was already on the gear.
    if (!returnFocus.current) returnFocus.current = document.activeElement as HTMLElement | null;
    setOpen(true);
  };

  // Close the dialog (Esc, ×, the backdrop). Closing puts focus on the gear;
  // put it back where it was, so typing goes into the answer box again and
  // Enter doesn't reopen Settings. With nowhere to go back to, leave the gear
  // too. All at once, so a key pressed right after already goes to the right place.
  const close = () => {
    if (dialog.current?.open) dialog.current.close();
    setOpen(false);
    // Closed from the dialog (Esc, ×, the backdrop): take its history entry away too.
    if (entryState().settings) goBack();
    const back = returnFocus.current;
    returnFocus.current = null;
    if (back && back !== gear.current && back.isConnected) back.focus({ preventScroll: true });
    else if (document.activeElement === gear.current) gear.current?.blur();
  };

  /** True if a pointer event is outside the dialog's box, on the backdrop. */
  const onBackdrop = (e: MouseEvent<HTMLDialogElement>) => {
    if (e.target !== e.currentTarget) return false;
    const box = e.currentTarget.getBoundingClientRect();
    return e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom;
  };

  return (
    <>
      <button
        ref={gear}
        type="button"
        className="icon-button settings-button"
        aria-label="Settings"
        aria-haspopup="dialog"
        aria-expanded={open}
        // Before the click moves focus to the gear.
        onPointerDown={() => (returnFocus.current = document.activeElement as HTMLElement | null)}
        onClick={() =>
          whenSettled(() => {
            if (!entryState().settings) window.history.pushState({ ...entryState(), settings: true } satisfies EntryState, '');
            show();
          })
        }
        data-testid="settings-button"
      >
        <Gear />
      </button>
      <dialog
        ref={dialog}
        className="settings-dialog"
        aria-labelledby="settings-title"
        // Esc: close it here, so focus goes back at once.
        onCancel={(e) => {
          e.preventDefault();
          close();
        }}
        onClose={() => setOpen(false)}
        // A click on the backdrop closes it: pressed and released outside the box.
        // A click on the dialog's own scrollbar is inside the box, so it doesn't.
        onPointerDown={(e) => (pressOnBackdrop.current = onBackdrop(e))}
        onClick={(e) => {
          if (pressOnBackdrop.current && onBackdrop(e)) close();
          pressOnBackdrop.current = false;
        }}
        data-testid="settings"
      >
        {open && (
          <div className="settings">
            <div className="settings-head">
              <h2 id="settings-title">Settings</h2>
              <button type="button" className="icon-button" aria-label="Close" onClick={close}>
                ×
              </button>
            </div>
            <SyncPanel />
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
            <StreakEmails />
            {/* A short status line: how to add a voice is in the notice on the home screen (speech.no-voice). */}
            <p className="muted small" data-testid="voice-status">
              {voiceName
                ? `Voice: ${voiceName}`
                : noVoice
                  ? 'No Hebrew speech voice found. Audio buttons are disabled except for recorded files.'
                  : 'Looking for a Hebrew speech voice…'}
            </p>
            <p className="muted small">{ui('settings.recorded-voice').text.trim()}</p>
            <SpeechLog />
          </div>
        )}
      </dialog>
    </>
  );
}

/** Whether they get an email when their streak is about to go out. It's the account's, so there's nothing to show until that's loaded. */
function StreakEmails() {
  const on = useStreakEmails();
  const status = useCloudStatus();
  if (on === null) return null;
  return (
    <label className="check">
      <input type="checkbox" checked={on} disabled={status.state === 'error'} onChange={(e) => cloud.setStreakEmails(e.target.checked)} data-testid="streak-emails" />
      {ui('settings.streak-emails').text.trim()}
    </label>
  );
}

/** One log line: the time to the millisecond, what happened, the text, and any detail. */
function logLine(e: SpeechLogEntry): string {
  const d = new Date(e.t);
  const time = `${d.toTimeString().slice(0, 8)}.${String(d.getMilliseconds()).padStart(3, '0')}`;
  return [time, e.type, e.text, e.detail].filter(Boolean).join('  ');
}

/**
 * What the speaker has done lately (requests, starts, ends, errors), to find out
 * why audio isn't playing on someone's device. Read when opened, newest last.
 */
function SpeechLog() {
  const [lines, setLines] = useState<string[]>([]);
  const [copied, setCopied] = useState(false);
  const pre = useRef<HTMLPreElement>(null);
  const refresh = () => {
    setLines(speaker.log.slice(-60).map(logLine));
    setCopied(false);
  };
  const t = (key: UiKey) => ui(key).text.trim();
  // The voice and browser go first, so a log copied by hand has them too.
  const text = [`Voice: ${speaker.voiceName ?? 'none'}`, `Browser: ${navigator.userAgent}`, ...lines].join('\n');
  const copy = () => {
    // No clipboard (a page served over plain http, say a phone on the dev server):
    // select the log so it can be copied by hand.
    const selectLog = () => {
      if (pre.current) window.getSelection()?.selectAllChildren(pre.current);
    };
    if (!navigator.clipboard) return selectLog();
    navigator.clipboard.writeText(text).then(() => setCopied(true), selectLog);
  };
  return (
    <details className="speech-log" onToggle={(e) => e.currentTarget.open && refresh()}>
      <summary className="muted small">{t('settings.speech-log')}</summary>
      <pre ref={pre} className="small" data-testid="speech-log">
        {lines.length ? text : t('settings.speech-log-empty')}
      </pre>
      <div className="speech-log-actions">
        <button type="button" className="secondary small" onClick={refresh}>
          {t('settings.speech-log-refresh')}
        </button>
        <button type="button" className="secondary small" onClick={copy} disabled={!lines.length}>
          {t(copied ? 'settings.speech-log-copied' : 'settings.speech-log-copy')}
        </button>
      </div>
    </details>
  );
}
