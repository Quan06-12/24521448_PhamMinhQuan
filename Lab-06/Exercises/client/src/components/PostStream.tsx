import type { FeedStatus } from '../hooks/useSocialFeed';
import type { Post } from '../types/post';
import { EvidencePostCard } from './EvidencePostCard';

interface PostStreamProps {
  posts: Post[];
  status: FeedStatus;
  error: string | null;
}

// Post stream (Sprint 1). Stable key={post._id} on the mapped element fixes the legacy
// missing-key warning (p.23); the key belongs here, not inside the card component.
export function PostStream({ posts, status, error }: PostStreamProps) {
  return (
    <section className="post-stream" aria-labelledby="stream-title" aria-busy={status === 'loading'}>
      <h2 id="stream-title" className="section-title">
        Evidence feed
      </h2>

      {status === 'loading' && posts.length === 0 && <p className="feed-note">Loading evidence…</p>}

      {status === 'error' && (
        <p role="alert" className="feed-note feed-note--error">
          {error ?? 'Could not load the feed.'} Live updates still work once the API is running.
        </p>
      )}

      {status === 'ready' && posts.length === 0 && <p className="feed-note">No evidence posted yet.</p>}

      <ul className="post-list">
        {posts.map((post) => (
          <li key={post._id}>
            <EvidencePostCard post={post} />
          </li>
        ))}
      </ul>
    </section>
  );
}