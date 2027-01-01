import { useEffect, useState } from 'react';
import { cloud } from '../cloud/cloud';
import { ui } from '../copy/content';
import { Markdown } from '../copy/Markdown';
import { DEV_TOOLS, skipSignIn } from './DevChips';

/** How long to show only the brand while checking for an existing sign-in. */
const SPLASH_MS = 2000;

interface Props {
  /** Still finding out whether this device is already signed in. */
  checking: boolean;
  /** Signed in, with day 1 about to open: only the brand, however long that takes. */
  opening?: boolean;
  /** Signed in, but the account's progress can't be loaded: try again, or sign out. */
  unreachable: boolean;
  error?: string;
}

function Brand() {
  return (
    <>
      <p lang="he" dir="rtl" className="he signin-brand">
        עִבְרִית
      </p>
      <h1>
        {ui('app.name').text.trim()} <span className="alpha-label">{ui('app.alpha').text.trim()}</span>
      </h1>
    </>
  );
}

/** The brand alone, where the sign-in screen has it. */
export function Splash() {
  return (
    <div className="signin">
      <div className="signin-box">
        <Brand />
      </div>
    </div>
  );
}

/**
 * Fullscreen sign-in for signed-out visitors (only when cloud sync is set up),
 * shown over whatever address was opened (App.tsx). The address stays, so
 * signing in, or skipping it, shows the screen that was asked for.
 * While the existing sign-in is being checked, only the brand shows, so someone
 * who is already signed in never sees the sign-in options flash past. If the
 * check is slow, the options appear anyway so nobody is stuck.
 *
 * In dev tools builds (npm run dev and the PR previews, never production) the
 * options also include "Continue without signing in", which shows with them
 * after the splash even if the check is still running, for testing without an
 * account or a working sign-in.
 */
export function SignInScreen({ checking, opening = false, unreachable, error }: Props) {
  // Read as it renders: it's set before the sign-out that brings this screen up.
  const switchedFrom = cloud.switchedFrom;
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    if (!checking) return;
    const timer = setTimeout(() => setSlow(true), SPLASH_MS);
    return () => clearTimeout(timer);
  }, [checking]);

  return (
    <main className="signin" data-testid="sign-in-screen" aria-busy={checking || opening}>
      <div className="signin-box">
        <Brand />
        {!opening && (!checking || slow) && (
          <>
            {/* After "Not you?" on day 1's Start screen: which account they left. Plain text, so the address isn't a link. */}
            {switchedFrom !== null && (
              <p className="signin-switched" data-testid="signed-out-of">
                {ui('sign-in.switched').text.trim().replaceAll('{email}', switchedFrom)}
              </p>
            )}
            <Markdown copy={ui('sign-in.lede')} className="signin-lede" />
            <Markdown copy={ui(unreachable ? 'sign-in.unreachable' : 'sign-in.body')} />
            {unreachable ? (
              <div className="row signin-unreachable">
                <button type="button" className="primary" onClick={() => cloud.retry()}>
                  Try again
                </button>
                <button type="button" onClick={() => void cloud.signOut()}>
                  Sign out
                </button>
              </div>
            ) : checking ? (
              <p className="muted" role="status">
                Checking sign-in…
              </p>
            ) : (
              <button type="button" className="primary signin-button" onClick={() => void cloud.signIn()}>
                Sign in with Google
              </button>
            )}
            {switchedFrom !== null && !checking && <p className="small muted signin-picker">{ui('sign-in.picker').text.trim()}</p>}
            {error && <p className="small error">Sign-in failed: {error}</p>}
            {DEV_TOOLS && (
              <div className="signin-skip">
                <button type="button" onClick={skipSignIn}>
                  Continue without signing in
                </button>
                <p className="small muted">Previews and local dev only.</p>
              </div>
            )}
            {!checking && !unreachable && <p className="small muted">{ui('sign-in.alpha').text.trim()}</p>}
          </>
        )}
      </div>
    </main>
  );
}
