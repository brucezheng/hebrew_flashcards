import { useMemo } from 'react';
import type { Copy } from '../engine/types';
import { EditableCopy } from './editor';
import { renderMarkdown } from './render';

/** A piece of copy, rendered from Markdown. In `npm run dev` it can be edited in place. */
export function Markdown({ copy, className = '' }: { copy: Copy; className?: string }) {
  const html = useMemo(() => renderMarkdown(copy.text), [copy.text]);
  // Empty copy (e.g. a section with no description yet) takes no space.
  const rendered = copy.text.trim() ? (
    <div className={`markdown ${className}`.trim()} dangerouslySetInnerHTML={{ __html: html }} />
  ) : null;
  // DEV is false in production builds, so the editor is left out of them.
  return import.meta.env.DEV ? <EditableCopy copy={copy}>{rendered}</EditableCopy> : rendered;
}

/** Markdown that is only part of a piece of copy (one quiz question), so it isn't editable in place. */
export function RichText({ text, className = '' }: { text: string; className?: string }) {
  const html = useMemo(() => renderMarkdown(text), [text]);
  return <div className={`markdown ${className}`.trim()} dangerouslySetInnerHTML={{ __html: html }} />;
}
