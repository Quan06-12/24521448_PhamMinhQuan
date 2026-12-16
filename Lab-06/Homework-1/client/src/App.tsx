import { useState } from 'react';
import { AuthDialog } from './components/AuthDialog';
import { EvidenceUploadForm, type EvidenceSubmission } from './components/EvidenceUploadForm';
import { PostStream } from './components/PostStream';
import { StoriesCarousel } from './components/StoriesCarousel';
import { useAuth } from './hooks/useAuth';
import { useSocialFeed } from './hooks/useSocialFeed';
import { useStories } from './hooks/useStories';
import { publishEvidence } from './lib/api';
import { firebaseReady } from './lib/firebase';
import './styles/global.css';

// HW1: incident Stories carousel, signed direct upload form, live evidence feed.
export default function App() {
  const { user, loading, signIn, signUp, signOut } = useAuth();
  const { posts, status, error, addPost } = useSocialFeed(user?.uid ?? null);
  const stories = useStories();
  const [authOpen, setAuthOpen] = useState(false);

  // Sign -> direct Cloudinary upload -> POST /api/v2/posts, then show the post at once.
  // The same post arrives again over Pusher and is dropped by the _id dedupe in mergePost.
  async function submitEvidence(
    input: EvidenceSubmission,
    onProgress: (percent: number) => void,
    signal: AbortSignal,
  ): Promise<void> {
    const post = await publishEvidence(input, onProgress, signal);
    addPost(post);
  }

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

        <StoriesCarousel stories={stories.stories} status={stories.status} now={stories.now} />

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