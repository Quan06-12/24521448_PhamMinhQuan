import { useState } from 'react';
import { AuthDialog } from './components/AuthDialog';
import { EvidenceUploadForm, type EvidenceSubmission } from './components/EvidenceUploadForm';
import { PostStream } from './components/PostStream';
import { StoriesStrip } from './components/StoriesStrip';
import { seedStories } from './data/stories';
import { useAuth } from './hooks/useAuth';
import { useSocialFeed } from './hooks/useSocialFeed';
import { firebaseReady } from './lib/firebase';
import './styles/global.css';

// Placeholder until EX1 adds the signed Cloudinary upload + POST /api/v2/posts.
async function submitEvidence(input: EvidenceSubmission): Promise<void> {
  void input;
  throw new Error('Upload API is not connected yet (Exercise 1).');
}

// Sprint 1 shell: Stories strip + evidence upload form + post stream (slide 9).
export default function App() {
  const { user, loading, signIn, signUp, signOut } = useAuth();
  const { posts, status, error } = useSocialFeed();
  const [authOpen, setAuthOpen] = useState(false);

  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>

      <header className="app-header">
        <div className="app-header__inner">
          <p className="brand">
            <span aria-hidden="true">⚖</span> #JusticeForHimassTanVuu
          </p>

          <div className="auth-area">
            {loading ? (
              <span className="muted">Checking session…</span>
            ) : user ? (
              <>
                <span>
                  Signed in as <strong>{user.username}</strong>
                </span>
                <button type="button" className="ghost-button" onClick={() => void signOut()}>
                  Sign out
                </button>
              </>
            ) : (
              <button type="button" onClick={() => setAuthOpen(true)} disabled={!firebaseReady}>
                Sign in
              </button>
            )}
          </div>
        </div>
      </header>

      <main id="main" className="layout">
        <h1 className="page-title">Social Evidence Feed</h1>

        {!firebaseReady && (
          <p role="alert" className="form-error">
            Firebase is not configured: fill in client/.env.local and restart the dev server.
          </p>
        )}

        <StoriesStrip stories={seedStories} />

        <div className="layout__grid">
          <aside className="layout__side">
            <EvidenceUploadForm signedIn={Boolean(user)} onSubmit={submitEvidence} />
          </aside>
          <div className="layout__main">
            <PostStream posts={posts} status={status} error={error} />
          </div>
        </div>
      </main>

      <AuthDialog
        open={authOpen}
        onClose={() => setAuthOpen(false)}
        onSignIn={signIn}
        onSignUp={signUp}
      />
    </>
  );
}