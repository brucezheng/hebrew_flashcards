// The prototype's copy, from src/content/prototypes/. It's loaded here, not in
// src/copy/content.ts, so production builds (which leave the prototype out)
// don't carry it. "Edit copy" saves to these files like any others.

import { parseCopyDoc } from '../../copy/format';
import type { Copy } from '../../engine/types';

const raw = import.meta.glob<string>('../../content/prototypes/*.md', { query: '?raw', import: 'default', eager: true });

/** One section of a file in src/content/prototypes/, or its intro when `section` is null. */
export function protoCopy(name: string, section: string | null): Copy {
  const src = raw[`../../content/prototypes/${name}.md`];
  if (src === undefined) throw new Error(`No copy file src/content/prototypes/${name}.md`);
  const doc = parseCopyDoc(src);
  const text = section === null ? doc.intro : doc.sections.find((s) => s.key === section)?.body;
  if (text === undefined) throw new Error(`No section "## ${section}" in src/content/prototypes/${name}.md`);
  return { text, file: `prototypes/${name}.md`, section };
}

/** One section of a file in src/content/prototypes/, if the file has it. */
export function protoCopyIf(name: string, section: string): Copy | undefined {
  const src = raw[`../../content/prototypes/${name}.md`];
  const text = src === undefined ? undefined : parseCopyDoc(src).sections.find((s) => s.key === section)?.body;
  return text === undefined ? undefined : { text, file: `prototypes/${name}.md`, section };
}
