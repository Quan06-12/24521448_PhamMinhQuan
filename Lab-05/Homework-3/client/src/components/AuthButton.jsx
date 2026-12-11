import { LogIn, LogOut } from 'lucide-react';
import { firebaseReady } from '../lib/firebase';

export function AuthButton({ user, ready, signIn, logOut, onError }) {
  if (!firebaseReady) return <span className="status-msg">Firebase not configured</span>;
  if (!ready) return null;
  return user ? (
    <button type="button" className="touch-btn" onClick={logOut}>
      <LogOut size={18} aria-hidden="true" /> Sign out
      <span className="visually-hidden"> ({user.displayName})</span>
    </button>
  ) : (
    <button type="button" className="touch-btn" onClick={() => signIn().catch((err) => onError(err.message))}>
      <LogIn size={18} aria-hidden="true" /> Sign in with Google
    </button>
  );
}