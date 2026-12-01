import { describe, expect, it } from 'vitest';
import { renderMarkdown } from './render';

describe('renderMarkdown', () => {
  it('renders Markdown', () => {
    expect(renderMarkdown('**Bold** and *italic*.\n\nSecond.')).toBe(
      '<p><strong>Bold</strong> and <em>italic</em>.</p>\n<p>Second.</p>\n',
    );
  });

  it('sets Hebrew in the Hebrew font, including inside formatting', () => {
    const html = renderMarkdown('Bet **בֵּית** means "house" (בַּיִת).');
    expect(html).toContain('<strong><span lang="he" dir="rtl" class="he inline-he">בֵּית</span></strong>');
    expect(html).toContain('(<span lang="he" dir="rtl" class="he inline-he">בַּיִת</span>)');
  });

  it('keeps a run of Hebrew words together, and never touches tags', () => {
    const html = renderMarkdown('[כ מ נ](https://example.org/כ)');
    expect(html).toContain('href="https://example.org/%D7%9B"');
    expect(html).toContain('>כ מ נ</span></a>');
  });

  it('shows raw HTML as text instead of inserting it', () => {
    const html = renderMarkdown('Hi <script>alert(1)</script> <b>x</b>');
    expect(html).not.toContain('<script>');
    expect(html).not.toContain('<b>');
    expect(html).toContain('&lt;script&gt;');
  });
});
