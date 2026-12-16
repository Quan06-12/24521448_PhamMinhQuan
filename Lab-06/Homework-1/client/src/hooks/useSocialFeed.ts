import { useCallback, useEffect, useState } from 'react';
import Pusher from 'pusher-js';
import { fetchFeed } from '../lib/api';
import { applyVerifyCount, mergePost, patchVerify, reconcileFeed } from '../lib/feedState';
import { PostSchema, VerifiedDeltaSchema, type Post } from '../types/post';

const CHANNEL = 'hw1-posts';

export type FeedStatus = 'loading' | 'ready' | 'error';

// viewerUid: refetch when the signed-in user changes, so verifiedByMe matches that user.
export function useSocialFeed(viewerUid: string | null = null) {
  const [posts, setPosts] = useState<Post[]>([]);
  const [status, setStatus] = useState<FeedStatus>('loading');
  const [error, setError] = useState<string | null>(null);

  // 1) Page of posts: fetched on mount and on sign-in/out, Zod-parsed, cancelled on cleanup.
  useEffect(() => {
    const controller = new AbortController();

    fetchFeed(controller.signal)
      .then((fresh) => {
        setPosts((prev) => reconcileFeed(prev, fresh));
        setStatus('ready');
        setError(null);
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setStatus('error');
        setError(err instanceof Error ? err.message : 'Could not load the feed');
      });

    return () => controller.abort();
  }, [viewerUid]);

  // 2) Real-time deltas: new posts and new verify counts, merged instead of refetching.
  useEffect(() => {
    const key = import.meta.env.VITE_PUSHER_KEY;
    if (!key) return;

    const pusher = new Pusher(key, { cluster: import.meta.env.VITE_PUSHER_CLUSTER });
    const channel = pusher.subscribe(CHANNEL);

    channel.bind('inserted', (raw: unknown) => {
      // Untrusted network payload: validate before it touches state.
      const parsed = PostSchema.safeParse(raw);
      if (parsed.success) setPosts((prev) => mergePost(prev, parsed.data));
    });

    channel.bind('verified', (raw: unknown) => {
      const parsed = VerifiedDeltaSchema.safeParse(raw);
      if (parsed.success) setPosts((prev) => applyVerifyCount(prev, parsed.data));
    });

    // Clean teardown on unmount (and on StrictMode's dev double-mount): no leaked sockets.
    return () => {
      channel.unbind_all();
      pusher.unsubscribe(CHANNEL);
      pusher.disconnect();
    };
  }, []);

  // Lets the upload flow show its own post immediately; Pusher's copy is then deduped by _id.
  const addPost = useCallback((doc: Post) => {
    setPosts((prev) => mergePost(prev, doc));
  }, []);

  // Optimistic verify / rollback / server-confirmed state, all through one setter.
  const setVerifyState = useCallback((id: string, verifiedByMe: boolean, verifyCount: number) => {
    setPosts((prev) => patchVerify(prev, id, verifiedByMe, verifyCount));
  }, []);

  return { posts, status, error, addPost, setVerifyState };
}