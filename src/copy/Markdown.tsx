import { useMemo } from 'react';
import type { Copy } from '../engine/types';
import { EditableCopy } from './editor';
import { renderMarkdown } from './render';

/** A piece of copy, rendered from Markdown. In `npm run dev` it can be edited in place. */
export function Markdown({ copy, className = '' }: { copy: Copy; className?: string }) {
  const html = useMemo(() => renderMarkdown(copy.text), [copy.text]);
  const rendered = <div className={`markdown ${className}`.trim()} dangerouslySetInnerHTML={{ __html: html }} />;
  // DEV is false in production builds, so the editor is left out of them.
  return import.meta.env.DEV ? <EditableCopy copy={copy}>{rendered}</EditableCopy> : rendered;
}
