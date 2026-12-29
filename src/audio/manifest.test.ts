import { describe, expect, it } from 'vitest';
import manifest from '../../public/audio/manifest.json';
import readings from '../../public/audio/readings/sources.json';
import verseTimes from '../data/verseTimes.json';
import { nfc } from '../engine/hebrew';

describe('public/audio/manifest.json', () => {
  it('names only files that are there', () => {
    const files = new Set(Object.keys(import.meta.glob('../../public/audio/**/*', { query: '?url' })));
    const missing = Object.values(manifest as Record<string, string>).filter((file) => !files.has(`../../public/audio/${file}`));
    expect(missing).toEqual([]);
  });

  it("plays each verse a person read aloud from that reading, with the reading's word times", () => {
    const byText = (map: Record<string, unknown>) => new Map(Object.entries(map).map(([text, v]) => [nfc(text), v]));
    const files = byText(manifest);
    const times = byText(verseTimes);
    for (const [file, reading] of Object.entries(readings as Record<string, { text: string; starts: number[] }>)) {
      expect(files.get(nfc(reading.text))).toBe(`readings/${file}`);
      expect(times.get(nfc(reading.text))).toEqual(reading.starts);
      expect(reading.starts.length).toBe(nfc(reading.text).split(/[ \u05BE]/).length);
    }
  });
});
