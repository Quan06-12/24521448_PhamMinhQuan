import { useState } from 'react';
import type { Post } from '../types/post';

// Strict props contract for a feed card (Sprint 1: typed PostProps).
export interface PostProps {
  post: Post;
}

const dateFormat = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short' });

// Ex 0.2 / Sprint 1: every action is a semantic <button> with aria-pressed + aria-label,
// replacing the legacy clickable <div className="post__option"> and console.log in JSX.
export function EvidencePostCard({ post }: PostProps) {
  const [liked, setLiked] = useState(false);
  const [verified, setVerified] = useState(false);
  const [shareNote, setShareNote] = useState('');

  async function share() {
    const data = { title: `Evidence by ${post.username}`, text: post.caption, url: post.mediaUrl };
    try {
      if (navigator.share) {
        await navigator.share(data);
        setShareNote('Shared');
      } else {
        await navigator.clipboard.writeText(post.mediaUrl);
        setShareNote('Link copied');
      }
    } catch {
      // User closed the share sheet or clipboard is blocked: nothing to undo.
      setShareNote('');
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
          aria-pressed={verified}
          aria-label={verified ? 'Remove verification' : 'Verify evidence'}
          onClick={() => setVerified((v) => !v)}
        >
          {verified ? '✔ Verified' : 'Verify'}
        </button>
        <button type="button" aria-label="Share evidence" onClick={share}>
          Share
        </button>
        <span className="evidence-card__note" aria-live="polite">
          {shareNote}
        </span>
      </div>
    </article>
  );
}