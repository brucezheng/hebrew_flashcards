// Dev-server endpoint for the in-app copy editor (src/copy/editor.tsx):
// POST /__copy { file, section, text } writes one piece of copy to its Markdown
// file in src/content/, and { file, section, heading } renames that section (or
// the file's "# Title", when section is null). Only in `npm run dev`; builds
// don't include it.

import { readFile, writeFile } from 'node:fs/promises';
import { resolve, sep } from 'node:path';
import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Plugin } from 'vite';
import { CopyFormatError, renameCopySection, setCopyText } from '../src/copy/format.ts';

const MAX_BODY = 200_000;
// Paths under src/content/: plain names, slash-separated, ending in .md.
const COPY_FILE = /^[\w-]+(\/[\w-]+)*\.md$/;

function reply(res: ServerResponse, status: number, body: object): void {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify(body));
}

/** Requests from the app itself only, so another website can't write files through it. */
function sameOrigin(req: IncomingMessage): boolean {
  const origin = req.headers.origin;
  if (!origin) return true;
  try {
    return new URL(origin).host === req.headers.host;
  } catch {
    return false;
  }
}

export function copyEditor(): Plugin {
  return {
    name: 'copy-editor',
    apply: 'serve',
    configureServer(server) {
      const contentDir = resolve(server.config.root, 'src/content');
      server.middlewares.use('/__copy', (req, res) => {
        if (req.method !== 'POST') return reply(res, 405, { error: 'POST only' });
        if (!sameOrigin(req)) return reply(res, 403, { error: 'Requests from other sites are refused' });
        if (!req.headers['content-type']?.startsWith('application/json')) return reply(res, 415, { error: 'Send JSON' });

        let raw = '';
        req.setEncoding('utf8');
        req.on('data', (chunk: string) => {
          raw += chunk;
          if (raw.length > MAX_BODY) req.destroy();
        });
        req.on('end', async () => {
          try {
            const { file, section, text, heading } = JSON.parse(raw) as { file?: unknown; section?: unknown; text?: unknown; heading?: unknown };
            if (typeof file !== 'string' || !COPY_FILE.test(file)) return reply(res, 400, { error: 'Bad file name' });
            if (section !== null && typeof section !== 'string') return reply(res, 400, { error: 'Bad section' });
            // Either new text for the section, or a new heading for it.
            if ((typeof text === 'string') === (typeof heading === 'string')) return reply(res, 400, { error: 'Send text or heading' });
            const path = resolve(contentDir, file);
            if (!path.startsWith(contentDir + sep)) return reply(res, 400, { error: 'Bad file name' });

            const before = await readFile(path, 'utf8');
            const after = typeof heading === 'string' ? renameCopySection(before, section, heading) : setCopyText(before, section, text as string);
            if (after !== before) await writeFile(path, after);
            reply(res, 200, { ok: true, changed: after !== before });
          } catch (e) {
            if (e instanceof CopyFormatError) reply(res, 400, { error: e.message });
            else if ((e as NodeJS.ErrnoException).code === 'ENOENT') reply(res, 404, { error: 'No such copy file' });
            else reply(res, 500, { error: String(e) });
          }
        });
      });
    },
  };
}
