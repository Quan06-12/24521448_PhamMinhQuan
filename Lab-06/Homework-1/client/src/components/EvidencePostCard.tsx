import { useId, useState } from 'react';
import type { Post } from '../types/post';

// Strict props contract for a feed card.
export interface PostProps {
  post: Post;
  viewerUid: string | null;
  // Optimistic verify in the parent; rejects (after rolling back) when the server says no.
  onVerify: (post: Post, next: boolean) => Promise<void>;
}

const dateFormat = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short' });

// Every action is a semantic <button> with aria-pressed + aria-label. HW1: Verify is stored on
// the server (count shared live over Pusher); Like stays a local UI toggle.
export function EvidencePostCard({ post, viewerUid, onVerify }: PostProps) {
  const noteId = useId();
  const [liked, setLiked] = useState(false);
  const [pending, setPending] = useState(false);
  const [note, setNote] = useState('');

  const ownPost = viewerUid !== null && viewerUid === post.authorUid;
  const verifyBlockedReason = !viewerUid ? 'Sign in to verify' : ownPost ? 'You cannot verify your own evidence' : '';
  const count = post.verifyCount;

  async function share() {
    const data = { title: `Evidence by ${post.username}`, text: post.caption, url: post.mediaUrl };
    try {
      if (navigator.share) {
        await navigator.share(data);
        setNote('Shared');
      } else {
        await navigator.clipboard.writeText(post.mediaUrl);
        setNote('Link copied');
      }
    } catch {
      // User closed the share sheet or clipboard is blocked: nothing to undo.
      setNote('');
    }
  }

  async function toggleVerify() {
    setPending(true);
    setNote('');
    try {
      await onVerify(post, !post.verifiedByMe);
    } catch (err) {
      setNote(err instanceof Error ? err.message : 'Could not update verification');
    } finally {
      setPending(false);
    }
  }

  return (
    <article className="evidence-card" aria-labelledby={`post-${post._id}-author`}>
      <header className="evidence-card__header">
        <h3 id={`post-${post._id}-author`} className="evidence-card__author">
          {post.username}
        </h3>
        <time dateTime={post.createdAt}>{dateFormat.format(new Date(post.createdAt))}</time>
      </header>

      <img
        className="evidence-card__media"
        src={post.mediaUrl}
        alt={post.caption ? `Evidence: ${post.caption}` : `Evidence uploaded by ${post.username}`}
        loading="lazy"
        decoding="async"
      />

      <p className="evidence-card__caption">{post.caption}</p>

      <div className="evidence-card__actions">
        <button
          type="button"
          aria-pressed={liked}
          aria-label={liked ? 'Unlike evidence' : 'Like evidence'}
          onClick={() => setLiked((v) => !v)}
        >
          {liked ? '♥ Liked' : '♡ Like'}
        </button>
        <button
          type="button"
          aria-pressed={post.verifiedByMe}
          aria-label={`${post.verifiedByMe ? 'Remove my verification' : 'Verify evidence'} (${count} ${count === 1 ? 'verification' : 'verifications'})`}
          aria-describedby={verifyBlockedReason ? noteId : undefined}
          disabled={Boolean(verifyBlockedReason) || pending}
          onClick={() => void toggleVerify()}
        >
          {post.verifiedByMe ? '✔ Verified' : 'Verify'} · {count}
        </button>
        <button type="button" aria-label="Share evidence" onClick={share}>
          Share
        </button>
        <span id={noteId} className="evidence-card__note" aria-live="polite">
          {note || verifyBlockedReason}
        </span>
      </div>
    </article>
  );
}