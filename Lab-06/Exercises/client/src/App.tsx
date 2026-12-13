import { useState } from 'react';
import { AuthDialog } from './components/AuthDialog';
import { useAuth } from './hooks/useAuth';
import { firebaseReady } from './lib/firebase';

// Temporary shell for commit 7: proves createRoot + auth work end to end.
// Replaced by the full Sprint 1 feed layout in a later commit.
export default function App() {
  const { user, loading, signIn, signUp, signOut } = useAuth();
  const [authOpen, setAuthOpen] = useState(false);

  return (
    <main>
      <h1>#JusticeForHimassTanVuu Evidence Feed</h1>

      {!firebaseReady && <p role="alert">Firebase is not configured: fill in client/.env.local.</p>}

      {loading ? (
        <p>Checking session…</p>
      ) : user ? (
        <p>
          Signed in as <strong>{user.username}</strong>{' '}
          <button type="button" onClick={signOut}>
            Sign out
          </button>
        </p>
      ) : (
        <button type="button" onClick={() => setAuthOpen(true)} disabled={!firebaseReady}>
          Sign in
        </button>
      )}

      <AuthDialog
        open={authOpen}
        onClose={() => setAuthOpen(false)}
        onSignIn={signIn}
        onSignUp={signUp}
      />
    </main>
  );
}