import { useEffect, useState } from 'react';
import { cloud } from '../cloud/cloud';

/** How long to show only the brand while checking for an existing sign-in. */
const SPLASH_MS = 2000;

interface Props {
  /** Still finding out whether this device is already signed in. */
  checking: boolean;
  error?: string;
  onSkip: () => void;
}

/**
 * Fullscreen sign-in for signed-out visitors (only when cloud sync is set up).
 * While the existing sign-in is being checked, only the brand shows, so someone
 * who is already signed in never sees the sign-in options flash past. If the
 * check is slow, the options appear anyway so nobody is stuck.
 */
export function SignInScreen({ checking, error, onSkip }: Props) {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    if (!checking) return;
    const timer = setTimeout(() => setSlow(true), SPLASH_MS);
    return () => clearTimeout(timer);
  }, [checking]);

  return (
    <main className="signin" data-testid="sign-in-screen" aria-busy={checking}>
      <div className="signin-box">
        <p lang="he" dir="rtl" className="he signin-brand">
          עִבְרִית
        </p>
        <h1>Biblical Hebrew</h1>
        {(!checking || slow) && (
          <>
            <p className="signin-lede">Learn to read the Hebrew Bible, starting with the alphabet.</p>
            <p>Sign in to save your progress to your account and pick up where you left off on any device.</p>
            {checking ? (
              <p className="muted" role="status">
                Checking sign-in…
              </p>
            ) : (
              <button type="button" className="primary signin-button" onClick={() => void cloud.signIn()}>
                Sign in with Google
              </button>
            )}
            {error && <p className="small error">Sign-in failed: {error}</p>}
            <button type="button" className="link signin-skip" onClick={onSkip}>
              Continue without signing in
            </button>
            <p className="muted small">Your progress will be saved on this device only. You can sign in later from Settings.</p>
          </>
        )}
      </div>
    </main>
  );
}
