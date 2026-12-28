import { expect, it } from 'vitest';
import { MARKS, parseCollect, THENS } from './collectOptions';
import { protoCopy } from './copy';

it('keeps saved options, and falls back for any it does not know', () => {
  expect(parseCollect('{"mark":"beside","then":"check"}')).toEqual({ mark: 'beside', then: 'check' });
  const start = { mark: 'corner', then: 'question' };
  expect(parseCollect(null)).toEqual(start);
  expect(parseCollect('not json')).toEqual(start);
  expect(parseCollect('{"mark":"sparkles","then":"card"}')).toEqual({ mark: 'corner', then: 'card' });
});

it('has a name for every option', () => {
  for (const key of [...MARKS.map((m) => `mark-${m}`), ...THENS.map((t) => `then-${t}`)]) expect(protoCopy('verse', key).text.trim()).toBeTruthy();
});
