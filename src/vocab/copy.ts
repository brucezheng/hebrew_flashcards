// Vocab's copy (the word lessons and the verse of the day), from src/content/vocab/.
// It's loaded here, not in src/copy/content.ts, so production builds (which
// leave Vocab out until it launches) don't carry it. "Edit copy" saves to these
// files like any others.

import { parseCopyDoc } from '../copy/format';
import type { Copy } from '../engine/types';

const raw = import.meta.glob<string>('../content/vocab/*.md', { query: '?raw', import: 'default', eager: true });

/** One section of a file in src/content/vocab/, or its intro when `section` is null. */
export function vocabCopy(name: string, section: string | null): Copy {
  const src = raw[`../content/vocab/${name}.md`];
  if (src === undefined) throw new Error(`No copy file src/content/vocab/${name}.md`);
  const doc = parseCopyDoc(src);
  const text = section === null ? doc.intro : doc.sections.find((s) => s.key === section)?.body;
  if (text === undefined) throw new Error(`No section "## ${section}" in src/content/vocab/${name}.md`);
  return { text, file: `vocab/${name}.md`, section };
}

/** One section of a file in src/content/vocab/, if the file has it. */
export function vocabCopyIf(name: string, section: string): Copy | undefined {
  const src = raw[`../content/vocab/${name}.md`];
  const text = src === undefined ? undefined : parseCopyDoc(src).sections.find((s) => s.key === section)?.body;
  return text === undefined ? undefined : { text, file: `vocab/${name}.md`, section };
}
