import type { FeedStatus } from '../hooks/useSocialFeed';
import type { Post } from '../types/post';
import { EvidencePostCard } from './EvidencePostCard';

interface PostStreamProps {
  posts: Post[];
  status: FeedStatus;
  error: string | null;
  viewerUid: string | null;
  onVerify: (post: Post, next: boolean) => Promise<void>;
}

// Post stream. Stable key={post._id} on the mapped element (not inside the card component).
export function PostStream({ posts, status, error, viewerUid, onVerify }: PostStreamProps) {
  return (
    <section className="post-stream" aria-labelledby="stream-title" aria-busy={status === 'loading'}>
      <h2 id="stream-title" className="section-title">
        Evidence feed
      </h2>

      {status === 'loading' && posts.length === 0 && <p className="feed-note">Loading evidence…</p>}

      {status === 'error' && (
        <p role="alert" className="feed-note feed-note--error">
          Could not load the feed ({error ?? 'unknown error'}). Start the API server, then reload.
        </p>
      )}

      {status === 'ready' && posts.length === 0 && <p className="feed-note">No evidence posted yet.</p>}

      <ul className="post-list">
        {posts.map((post) => (
          <li key={post._id}>
            <EvidencePostCard post={post} viewerUid={viewerUid} onVerify={onVerify} />
          </li>
        ))}
      </ul>
    </section>
  );
}