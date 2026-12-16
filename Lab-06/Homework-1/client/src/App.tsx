import { useState } from 'react';
import { AuthDialog } from './components/AuthDialog';
import { EvidenceUploadForm, type EvidenceSubmission } from './components/EvidenceUploadForm';
import { PostStream } from './components/PostStream';
import { StoriesCarousel } from './components/StoriesCarousel';
import { useAuth } from './hooks/useAuth';
import { useSocialFeed } from './hooks/useSocialFeed';
import { useStories } from './hooks/useStories';
import { publishEvidence, publishStory, setVerified } from './lib/api';
import { firebaseReady } from './lib/firebase';
import type { Post } from './types/post';
import './styles/global.css';

// HW1: incident Stories carousel, signed direct upload form (post or story), live evidence feed
// with server-backed Verify Evidence.
export default function App() {
  const { user, loading, signIn, signUp, signOut } = useAuth();
  const viewerUid = user?.uid ?? null;
  const { posts, status, error, addPost, setVerifyState } = useSocialFeed(viewerUid);
  const stories = useStories();
  const [authOpen, setAuthOpen] = useState(false);

  // Sign -> direct Cloudinary upload -> POST /api/v2/posts or /stories, then show it at once.
  // The same document arrives again over Pusher and is dropped by the _id dedupe.
  async function submitUpload(
    input: EvidenceSubmission,
    onProgress: (percent: number) => void,
    signal: AbortSignal,
  ): Promise<void> {
    if (input.target === 'story') {
      stories.addStory(await publishStory({ label: input.text, file: input.file }, onProgress, signal));
      return;
    }
    addPost(await publishEvidence({ caption: input.text, file: input.file }, onProgress, signal));
  }

  // Optimistic Verify: flip at once, then apply the server's numbers, or roll back and rethrow
  // so the card can show the reason (401 / 403 / 404).
  async function verify(post: Post, next: boolean): Promise<void> {
    const before = { verifiedByMe: post.verifiedByMe, verifyCount: post.verifyCount };
    setVerifyState(post._id, next, post.verifyCount + (next ? 1 : -1));
    try {
      const result = await setVerified(post._id, next);
      setVerifyState(result._id, result.verifiedByMe, result.verifyCount);
    } catch (err) {
      setVerifyState(post._id, before.verifiedByMe, before.verifyCount);
      throw err;
    }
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
            <EvidenceUploadForm signedIn={Boolean(user)} onSubmit={submitUpload} />
          </aside>
          <div className="layout__main">
            <PostStream posts={posts} status={status} error={error} viewerUid={viewerUid} onVerify={verify} />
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