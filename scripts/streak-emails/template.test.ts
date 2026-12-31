import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { reminderEmail } from './template.ts';

const url = 'https://app.example';

describe('reminderEmail', () => {
  it('says how long the fire has burned, in both versions', () => {
    for (const [days, said] of [[1, 'for 1 day.'], [12, 'for 12 days.']] as const) {
      const { html, text } = reminderEmail({ days, url });
      expect(html).toContain(said);
      expect(text).toContain(said);
    }
  });

  it("shows images the app has, at the app's address", () => {
    const srcs = [...reminderEmail({ days: 3, url }).html.matchAll(/<img src="([^"]+)"/g)].map((m) => m[1]);
    expect(srcs).toHaveLength(2);
    for (const src of srcs) {
      expect(src.startsWith(`${url}/images/`)).toBe(true);
      expect(existsSync(`public${new URL(src).pathname}`)).toBe(true);
    }
  });

  it('links to unsubscribe and settings only when it has somewhere to send them', () => {
    const without = reminderEmail({ days: 3, url });
    expect(without.html + without.text).not.toContain('Unsubscribe');
    const { html, text } = reminderEmail({ days: 3, url, unsubscribe: `${url}/stop`, settings: `${url}/settings` });
    expect(without.headers).toBeUndefined();
    expect(reminderEmail({ days: 3, url, unsubscribe: `${url}/stop` }).headers).toEqual({ 'List-Unsubscribe': `<${url}/stop>` });
    for (const link of [`${url}/stop`, `${url}/settings`]) {
      expect(html).toContain(`href="${link}"`);
      expect(text).toContain(link);
    }
  });
});
