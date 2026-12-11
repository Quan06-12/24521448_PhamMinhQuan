import { LogIn, LogOut } from 'lucide-react';
import { firebaseReady } from '../lib/firebase';

export function AuthButton({ user, ready, signIn, logOut }) {
  if (!firebaseReady) return <span className="status-msg">Firebase not configured</span>;
  if (!ready) return null;
  return user ? (
    <button type="button" className="touch-btn" onClick={logOut}>
      <LogOut size={18} aria-hidden="true" /> Sign out ({user.displayName})
    </button>
  ) : (
    <button type="button" className="touch-btn" onClick={() => signIn().catch(() => {})}>
      <LogIn size={18} aria-hidden="true" /> Sign in to endorse
    </button>
  );
}