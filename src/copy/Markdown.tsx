import { useLayoutEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { DEMOS } from '../components/demos';
import type { Copy } from '../engine/types';
import { EditableCopy, EditableHeading } from './editor';
import { renderMarkdown } from './render';

/** A piece of copy, rendered from Markdown. In `npm run dev` it can be edited in place. */
export function Markdown({ copy, className = '' }: { copy: Copy; className?: string }) {
  const html = useMemo(() => renderMarkdown(copy.text), [copy.text]);
  // A state, not a ref: the div is remade when the copy editor closes, and its demos must follow.
  const [root, setRoot] = useState<HTMLDivElement | null>(null);
  const demos = useDemos(root, html);
  // Empty copy (e.g. a section with no description yet) takes no space.
  const rendered = copy.text.trim() ? (
    <>
      <div ref={setRoot} className={`markdown ${className}`.trim()} dangerouslySetInnerHTML={{ __html: html }} />
      {demos}
    </>
  ) : null;
  // DEV is false in production builds, so the editor is left out of them. Keyed by
  // where the copy lives, so an editor left open doesn't follow the screen to other copy.
  return import.meta.env.DEV ? (
    <EditableCopy key={copyPlace(copy.file, copy.section)} copy={copy}>
      {rendered}
    </EditableCopy>
  ) : (
    rendered
  );
}

/**
 * A page's heading, from a copy file: its "## section", or the file's "# Title"
 * when `section` is null. In `npm run dev` it can be renamed in place.
 */
export function CopyHeading(props: { file: string; section: string | null; text: string; problem?: (name: string) => string | null }) {
  // Keyed like Markdown's editor: going to another page closes an open rename.
  return import.meta.env.DEV ? <EditableHeading key={copyPlace(props.file, props.section)} {...props} /> : <h2>{props.text}</h2>;
}

/** Which file and section a piece of copy comes from, as a key for its editor. */
const copyPlace = (file: string, section: string | null) => `${file}\n${section ?? ''}`;

/** Markdown that is only part of a piece of copy (one quiz question), so it isn't editable in place. */
export function RichText({ text, className = '' }: { text: string; className?: string }) {
  const html = useMemo(() => renderMarkdown(text), [text]);
  return <div className={`markdown ${className}`.trim()} dangerouslySetInnerHTML={{ __html: html }} />;
}

/**
 * The demos the copy asks for (`![…](demo:name?params)`), each drawn into its slot
 * in the rendered HTML. A demo's steps are the numbered list written straight after
 * it, which render.ts puts in the slot: one step per item, as HTML.
 */
function useDemos(root: HTMLElement | null, html: string) {
  const [slots, setSlots] = useState<{ slot: HTMLElement; steps: string[] }[]>([]);
  useLayoutEffect(() => {
    const found = Array.from(root?.querySelectorAll<HTMLElement>('.md-demo') ?? []);
    setSlots(
      found.map((slot) => ({
        slot,
        steps: Array.from(slot.querySelectorAll(':scope > .md-demo-steps > li'), (li) => li.innerHTML),
      })),
    );
  }, [root, html]);
  return slots.map(({ slot, steps }, i) => {
    const Demo = DEMOS[slot.dataset.demo ?? ''];
    const params = Object.fromEntries(new URLSearchParams(slot.dataset.params ?? ''));
    return Demo ? createPortal(<Demo alt={slot.dataset.alt ?? ''} params={params} steps={steps} />, slot, `${html.length}:${i}`) : null;
  });
}
