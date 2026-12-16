import { useCallback, useEffect, useState } from 'react';
import { fetchReactions } from '../lib/api';
import { subscribe } from '../lib/realtime';
import { activeReactions, mergeReaction } from '../lib/trackerText';
import { ReactionSchema, type Reaction } from '../types/tracker';
import type { LoadStatus } from './useTracker';

const MINUTE = 60_000;

// Fan reaction stories: REST load, Pusher "inserted" deltas deduped by _id, and a minute clock
// that hides stories once their 24 h are over (MongoDB's TTL monitor deletes them a bit later).
export function useReactions() {
  const [reactions, setReactions] = useState<Reaction[]>([]);
  const [status, setStatus] = useState<LoadStatus>('loading');
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const controller = new AbortController();
    fetchReactions(controller.signal)
      .then((list) => {
        setReactions((prev) => list.reduce(mergeReaction, prev));
        setStatus('ready');
      })
      .catch(() => {
        if (!controller.signal.aborted) setStatus('error');
      });

    const unsubscribe = subscribe('hw3-reactions', 'inserted', (raw) => {
      const parsed = ReactionSchema.safeParse(raw);
      if (parsed.success) setReactions((prev) => mergeReaction(prev, parsed.data));
    });
    const timer = setInterval(() => setNow(Date.now()), MINUTE);

    return () => {
      controller.abort();
      unsubscribe();
      clearInterval(timer);
    };
  }, []);

  // The poster sees their reaction at once; the Pusher copy is then dropped by the _id dedupe.
  const addReaction = useCallback((r: Reaction) => setReactions((prev) => mergeReaction(prev, r)), []);

  return { reactions: activeReactions(reactions, now), status, now, addReaction };
}
