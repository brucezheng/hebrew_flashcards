import { useState } from 'react';
import { unsubscribe } from '../cloud/unsubscribe';
import { ui, type UiKey } from '../copy/content';
import { Markdown } from '../copy/Markdown';
import { parseUnsubscribeLink } from '../engine/reminder';

/**
 * Where the streak email's Unsubscribe link goes (/unsubscribe), in place of the
 * app, as whoever opens it may not be signed in. It asks first: mail scanners
 * open every link in an email, and mustn't unsubscribe anyone by doing it.
 */
export function UnsubscribePage() {
  const [link] = useState(() => parseUnsubscribeLink(window.location.search));
  const [state, setState] = useState<'ask' | 'working' | 'done' | 'refused' | 'failed'>(link ? 'ask' : 'refused');
  const text = (key: UiKey) => ui(key).text.trim();
  const stop = () => {
    if (!link) return;
    setState('working');
    void unsubscribe(link).then(setState);
  };
  const title = text(state === 'done' ? 'unsubscribe.done-title' : 'unsubscribe.title');
  const asking = state !== 'done' && state !== 'refused';

  return (
    <main className="signin" data-testid="unsubscribe-page">
      <title>{`${title} · ${text('app.name')}`}</title>
      <div className="signin-box">
        <p lang="he" dir="rtl" className="he signin-brand">
          עִבְרִית
        </p>
        <h1>{title}</h1>
        <div role="status">
          <Markdown copy={ui(`unsubscribe.${state === 'working' ? 'ask' : state}`)} />
        </div>
        {asking && (
          <button type="button" className="primary signin-button" disabled={state === 'working'} onClick={stop}>
            {text(state === 'working' ? 'unsubscribe.working' : 'unsubscribe.button')}
          </button>
        )}
      </div>
    </main>
  );
}
