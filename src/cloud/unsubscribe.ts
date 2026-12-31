// Turns an account's streak emails off from the email's own link, signed out.
// The link has a key that only the job that sends the emails and the account's
// owner can read. Writing it as `streakEmails`, in place of true or false, is
// the one change firestore.rules lets someone signed out make, and only with
// the right key. So this needs no server.
//
// Only loaded on the unsubscribe page. Firestore Lite, as there's nothing to
// listen to, and with no sign-in: it works the same whoever is signed in here.

import type { UnsubscribeLink } from '../engine/reminder';
import { cloudConfigured, firebaseConfig } from './cloud';

/** Whether it worked: 'refused' when the link isn't right, 'failed' when it couldn't be tried (offline, say). */
export async function unsubscribe({ uid, key }: UnsubscribeLink): Promise<'done' | 'refused' | 'failed'> {
  if (!cloudConfigured) return 'failed';
  try {
    const [{ initializeApp, getApps }, { getFirestore, connectFirestoreEmulator, doc, updateDoc }] = await Promise.all([import('firebase/app'), import('firebase/firestore/lite')]);
    const existing = getApps().find((a) => a.name === 'unsubscribe');
    const db = getFirestore(existing ?? initializeApp(firebaseConfig as Required<typeof firebaseConfig>, 'unsubscribe'));
    if (!existing && import.meta.env.VITE_FIREBASE_EMULATORS === 'true') connectFirestoreEmulator(db, '127.0.0.1', 8080);
    await updateDoc(doc(db, 'users', uid), { streakEmails: key });
    return 'done';
  } catch (e) {
    const code = (e as { code?: string }).code ?? '';
    return /permission-denied|not-found/.test(code) ? 'refused' : 'failed';
  }
}
