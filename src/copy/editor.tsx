// The copy editor, for `npm run dev` only. "Edit copy" (bottom right) outlines
// every piece of copy; click one to edit its Markdown, or a page's heading to
// rename it. Save writes it to its file in src/content/ through the dev server
// (scripts/vite-copy-editor.ts), and Vite then shows the change in place.
// Production builds leave all of this out.

import { useState, useSyncExternalStore, type KeyboardEvent, type ReactNode, type SyntheticEvent } from 'react';
import type { Copy } from '../engine/types';
import { copyTextProblem, headingProblem } from './format';
import { renderMarkdown } from './render';

const STORAGE_KEY = 'hebrew-flashcards:edit-copy';
const listeners = new Set<() => void>();
let editMode: boolean | undefined;

function getEditMode(): boolean {
  if (editMode === undefined) {
    try {
      editMode = localStorage.getItem(STORAGE_KEY) === '1';
    } catch {
      editMode = false;
    }
  }
  return editMode;
}

function setEditMode(on: boolean): void {
  editMode = on;
  try {
    if (on) localStorage.setItem(STORAGE_KEY, '1');
    else localStorage.removeItem(STORAGE_KEY);
  } catch {
    // not remembered across reloads
  }
  for (const l of listeners) l();
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};

const useEditMode = () => useSyncExternalStore(subscribe, getEditMode, getEditMode);

const where = (copy: Copy) => `src/content/${copy.file} › ${copy.section === null ? 'intro' : `## ${copy.section}`}`;

export function CopyEditToggle() {
  const on = useEditMode();
  return (
    <button
      type="button"
      className={`dev-chip copy-toggle ${on ? 'on' : ''}`}
      aria-pressed={on}
      title="Dev only: edit the app's text in place"
      onClick={() => setEditMode(!on)}
    >
      {on ? 'Editing copy: click outlined text' : 'Edit copy'}
    </button>
  );
}

/** Shown only while editing copy: for copy with no place of its own on screen, like a quiz's question list. */
export function EditOnly({ children }: { children: ReactNode }) {
  return useEditMode() ? <>{children}</> : null;
}

export function EditableCopy({ copy, children }: { copy: Copy; children: ReactNode }) {
  const on = useEditMode();
  const [draft, setDraft] = useState<string | null>(null);
  if (draft !== null) return <CopyEditor copy={copy} draft={draft} onDraft={setDraft} onClose={() => setDraft(null)} />;
  if (!on) return <>{children}</>;
  const open = (e: SyntheticEvent) => {
    // A demo in the copy (the letter card tour, the alphabet chart) keeps working:
    // its buttons and letters are for using, and the text around it opens the editor.
    // Copy a demo draws itself (the sound changes demo's notes) sits inside the demo,
    // so only a demo within this copy is left alone, not one around it.
    const demo = e.target instanceof Element ? e.target.closest('.md-demo') : null;
    if (demo && e.currentTarget.contains(demo)) return;
    e.preventDefault(); // don't follow links in the copy
    e.stopPropagation(); // or trigger the page's own click and key handlers
    setDraft(copy.text);
  };
  return (
    <div
      className="copy-editable"
      role="button"
      tabIndex={0}
      title={`Edit ${where(copy)}`}
      data-copy={where(copy)}
      onClick={open}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') open(e);
      }}
    >
      {children ?? <span className="copy-empty">Empty: click to write it</span>}
    </div>
  );
}

/** Writes a change to a copy file through the dev server (scripts/vite-copy-editor.ts). */
async function postCopy(change: { file: string; section: string | null } & ({ text: string } | { heading: string })): Promise<void> {
  const res = await fetch('/__copy', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(change),
  });
  const body = (await res.json().catch(() => ({}))) as { error?: string };
  if (!res.ok) throw new Error(body.error ?? `The dev server answered ${res.status}`);
}

/** Saving state for an editor: `save` runs `write`, then closes the editor, or shows what went wrong. */
function useSave(write: () => Promise<void>, onClose: () => void, blocked: boolean) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const save = async () => {
    if (blocked || saving) return;
    setSaving(true);
    setError(null);
    try {
      await write();
      onClose(); // Vite reloads the changed file and the new text appears
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setSaving(false);
    }
  };
  return { saving, error, save };
}

/**
 * A page's heading: its "## section" in the file, or the file's "# Title" when
 * `section` is null. While editing copy, click it to rename it. `problem` says
 * why a new name won't do, beyond what any heading needs (see headingProblem).
 */
export function EditableHeading({ file, section, text, problem }: HeadingProps) {
  const on = useEditMode();
  const [draft, setDraft] = useState<string | null>(null);
  const place = headingWhere(file, section);
  if (draft !== null) {
    return <HeadingEditor file={file} section={section} draft={draft} onDraft={setDraft} problem={problem} onClose={() => setDraft(null)} />;
  }
  if (!on) return <h2>{text}</h2>;
  const open = (e: SyntheticEvent) => {
    e.preventDefault();
    e.stopPropagation(); // not the page's own click and key handlers
    setDraft(text);
  };
  return (
    <h2
      className="copy-editable"
      role="button"
      tabIndex={0}
      title={`Rename ${place}`}
      data-copy={place}
      onClick={open}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') open(e);
      }}
    >
      {text}
    </h2>
  );
}

interface HeadingProps {
  file: string;
  section: string | null;
  text: string;
  problem?: (name: string) => string | null;
}

const headingWhere = (file: string, section: string | null) => `src/content/${file} › ${section === null ? '# title' : `## ${section}`}`;

function HeadingEditor({
  file,
  section,
  draft,
  onDraft,
  problem: extraProblem,
  onClose,
}: Omit<HeadingProps, 'text'> & { draft: string; onDraft: (text: string) => void; onClose: () => void }) {
  const place = headingWhere(file, section);
  const problem = headingProblem(draft) ?? extraProblem?.(draft) ?? null;
  const { saving, error, save } = useSave(() => postCopy({ file, section, heading: draft }), onClose, problem !== null);

  const onKeyDown = (e: KeyboardEvent) => {
    e.stopPropagation(); // keep the lesson and study shortcuts out of the editor
    if (e.key === 'Escape') onClose();
    else if (e.key === 'Enter') {
      e.preventDefault();
      void save();
    }
  };

  return (
    <div className="copy-editor" data-testid="heading-editor" onClick={(e) => e.stopPropagation()} onKeyDown={onKeyDown}>
      <div className="copy-editor-where">{place}</div>
      <input className="copy-editor-heading" value={draft} onChange={(e) => onDraft(e.target.value)} aria-label={`New heading for ${place}`} autoFocus />
      {(problem || error) && <p className="copy-editor-error">{problem ?? error}</p>}
      <div className="copy-editor-actions">
        <button type="button" className="primary" disabled={saving || problem !== null} onClick={() => void save()}>
          {saving ? 'Saving…' : 'Rename'} <kbd>↵</kbd>
        </button>
        <button type="button" className="secondary" onClick={onClose}>
          Cancel <kbd>Esc</kbd>
        </button>
      </div>
    </div>
  );
}

interface EditorProps {
  copy: Copy;
  draft: string;
  onDraft: (text: string) => void;
  onClose: () => void;
}

function CopyEditor({ copy, draft, onDraft, onClose }: EditorProps) {
  const problem = copyTextProblem(draft);
  const { saving, error, save } = useSave(() => postCopy({ file: copy.file, section: copy.section, text: draft }), onClose, problem !== null);

  const onKeyDown = (e: KeyboardEvent) => {
    e.stopPropagation(); // keep the lesson and study shortcuts out of the editor
    if (e.key === 'Escape') onClose();
    else if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      void save();
    }
  };

  return (
    <div className="copy-editor" data-testid="copy-editor" onClick={(e) => e.stopPropagation()} onKeyDown={onKeyDown}>
      <div className="copy-editor-where">{where(copy)}</div>
      <textarea
        value={draft}
        onChange={(e) => onDraft(e.target.value)}
        rows={Math.max(3, draft.split('\n').length + 1)}
        aria-label={`Markdown for ${where(copy)}`}
        autoFocus
      />
      <div className="copy-editor-label">Preview</div>
      <div className="copy-editor-preview markdown" dangerouslySetInnerHTML={{ __html: renderMarkdown(draft) }} />
      {(problem || error) && <p className="copy-editor-error">{problem ?? error}</p>}
      <div className="copy-editor-actions">
        <button type="button" className="primary" disabled={saving || problem !== null} onClick={() => void save()}>
          {saving ? 'Saving…' : 'Save'} <kbd>⌘↵</kbd>
        </button>
        <button type="button" className="secondary" onClick={onClose}>
          Cancel <kbd>Esc</kbd>
        </button>
      </div>
    </div>
  );
}
