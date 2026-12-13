import { useCallback, useEffect, useState } from 'react';
import Pusher from 'pusher-js';
import { PostListSchema, PostSchema, type Post } from '../types/post';

const API = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:5000';
const CHANNEL = 'posts';
const EVENT = 'inserted';

// Pure helper: prepend a post unless its _id is already in the list (delta merge, Ex 0.2).
export function mergePost(prev: Post[], doc: Post): Post[] {
  return prev.some((p) => p._id === doc._id) ? prev : [doc, ...prev];
}

export type FeedStatus = 'loading' | 'ready' | 'error';

export function useSocialFeed(initialPosts: Post[] = []) {
  const [posts, setPosts] = useState<Post[]>(initialPosts);
  const [status, setStatus] = useState<FeedStatus>('loading');
  const [error, setError] = useState<string | null>(null);

  // 1) Initial page: fetched ONCE, parsed with Zod, cancelled on unmount (AbortController).
  useEffect(() => {
    const controller = new AbortController();

    (async () => {
      try {
        const res = await fetch(`${API}/api/v2/posts`, { signal: controller.signal });
        if (!res.ok) throw new Error(`GET /api/v2/posts failed: HTTP ${res.status}`);
        const parsed = PostListSchema.safeParse(await res.json());
        if (!parsed.success) throw new Error('Server returned posts in an unexpected shape');
        // Keep any post that arrived over Pusher while the request was in flight.
        setPosts((prev) => parsed.data.reduceRight(mergePost, prev));
        setStatus('ready');
        setError(null);
      } catch (err) {
        if (controller.signal.aborted) return;
        setStatus('error');
        setError(err instanceof Error ? err.message : 'Could not load the feed');
      }
    })();

    return () => controller.abort();
  }, []);

  // 2) Real-time deltas: merge each incoming post instead of refetching the whole /posts list.
  useEffect(() => {
    const key = import.meta.env.VITE_PUSHER_KEY;
    if (!key) return;

    const pusher = new Pusher(key, { cluster: import.meta.env.VITE_PUSHER_CLUSTER });
    const channel = pusher.subscribe(CHANNEL);

    channel.bind(EVENT, (raw: unknown) => {
      // Untrusted network payload: validate before it touches state.
      const parsed = PostSchema.safeParse(raw);
      if (!parsed.success) return;
      setPosts((prev) => mergePost(prev, parsed.data));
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

  return { posts, status, error, addPost };
}