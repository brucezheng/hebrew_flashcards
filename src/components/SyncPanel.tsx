import { useState } from 'react';
import { cloud } from '../cloud/cloud';
import { useCloudStatus } from '../cloud/useCloud';
import { ui } from '../copy/content';
import { Markdown } from '../copy/Markdown';

function time(ms: number): string {
  return new Date(ms).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

export function SyncPanel() {
  const status = useCloudStatus();
  // Signing out first waits a moment for the last changes to save.
  const [leaving, setLeaving] = useState(false);
  const signOut = () => {
    setLeaving(true);
    void cloud.signOut().finally(() => setLeaving(false));
  };
  if (status.state === 'off') return null;

  if (status.state === 'loading') return <p className="muted small">Loading sync…</p>;

  if (status.state === 'signed-out') {
    return (
      <div className="sync" data-testid="sync">
        <Markdown copy={ui('sync.signed-out')} className="small" />
        <button type="button" onClick={() => void cloud.signIn()}>
          Sign in with Google
        </button>
        {status.error && <p className="small error">Sign-in failed: {status.error}</p>}
      </div>
    );
  }

  const who = status.user.email ?? status.user.name ?? 'your account';
  const offline = 'Offline: progress is saved on this device and will sync when you are back online.';
  let line: string;
  switch (status.state) {
    case 'connecting':
      line = navigator.onLine ? 'Connecting…' : offline;
      break;
    case 'unreachable':
      line = navigator.onLine ? `Couldn't reach your account: ${status.error}. Progress is still saved on this device.` : offline;
      break;
    case 'pending':
      line = navigator.onLine ? 'Saving…' : offline;
      break;
    case 'synced':
      line = `Synced at ${time(status.lastSynced)}`;
      break;
    case 'error':
      line = `Sync error: ${status.error}. Progress is still saved on this device.`;
      break;
  }

  return (
    <div className="sync" data-testid="sync">
      <p className={`small ${status.state === 'error' ? 'error' : ''}`}>
        {line} <span className="muted">· {who}</span>
      </p>
      <div className="row">
        {(status.state === 'error' || status.state === 'unreachable') && (
          <button type="button" onClick={() => cloud.retry()}>
            Retry
          </button>
        )}
        <button type="button" className="secondary" disabled={leaving} onClick={signOut}>
          {leaving ? 'Signing out…' : 'Sign out'}
        </button>
      </div>
    </div>
  );
}
