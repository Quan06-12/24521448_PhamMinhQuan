import { useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import { auth, googleProvider } from '../lib/firebase';

// Subscribes to Firebase auth state; the returned unsubscribe is the effect cleanup.
export function useAuth() {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(!auth); // nothing to wait for when Firebase is not configured

  useEffect(() => {
    if (!auth) return;
    return onAuthStateChanged(auth, (u) => {
      setUser(u);
      setReady(true);
    });
  }, []);

  const signIn = () => signInWithPopup(auth, googleProvider);
  const logOut = () => signOut(auth);

  return { user, ready, signIn, logOut };
}