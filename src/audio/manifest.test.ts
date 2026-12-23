import { describe, expect, it } from 'vitest';
import manifest from '../../public/audio/manifest.json';

describe('public/audio/manifest.json', () => {
  it('names only files that are there', () => {
    const files = new Set(Object.keys(import.meta.glob('../../public/audio/**/*', { query: '?url' })));
    const missing = Object.values(manifest as Record<string, string>).filter((file) => !files.has(`../../public/audio/${file}`));
    expect(missing).toEqual([]);
  });
});
