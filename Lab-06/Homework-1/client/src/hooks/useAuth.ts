import { useCallback, useEffect, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import { auth } from '../lib/firebase';
import type { SignInInput, SignUpInput } from '../types/auth';

// Plain, serialisable view of the signed-in user (no Firebase class in React state).
export interface AuthUser {
  uid: string;
  email: string | null;
  username: string;
}

function toAuthUser(user: User, fallbackName?: string): AuthUser {
  return {
    uid: user.uid,
    email: user.email,
    username: user.displayName ?? fallbackName ?? user.email?.split('@')[0] ?? 'anonymous',
  };
}

export function useAuth() {
  const [user, setUser] = useState<AuthUser | null>(null);
  // Starts true only when Firebase is configured; otherwise there is nothing to wait for.
  const [loading, setLoading] = useState<boolean>(auth !== null);

  // Ex 0.1 fix: legacy code used useEffect(..., [user, username]) and re-subscribed
  // onAuthStateChanged on every keystroke. Subscribe ONCE on mount, unsubscribe on unmount.
  useEffect(() => {
    if (!auth) return;
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser ? toAuthUser(firebaseUser) : null);
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  const signIn = useCallback(async ({ email, password }: SignInInput) => {
    if (!auth) throw new Error('Firebase is not configured (.env.local)');
    await signInWithEmailAndPassword(auth, email, password);
  }, []);

  const signUp = useCallback(async ({ email, password, username }: SignUpInput) => {
    if (!auth) throw new Error('Firebase is not configured (.env.local)');
    const cred = await createUserWithEmailAndPassword(auth, email, password);
    await updateProfile(cred.user, { displayName: username });
    // onAuthStateChanged fired before displayName was set, so update state once here.
    setUser(toAuthUser(cred.user, username));
  }, []);

  const signOut = useCallback(async () => {
    if (auth) await firebaseSignOut(auth);
  }, []);

  return { user, loading, signIn, signUp, signOut };
}