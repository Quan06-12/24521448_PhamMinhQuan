import { useCallback, useEffect, useMemo, useState } from 'react';
import Pusher from 'pusher-js';
import { fetchStories } from '../lib/api';
import { activeStories, mergeStory } from '../lib/feedState';
import { IncidentStorySchema, type IncidentStory } from '../types/story';

const CHANNEL = 'hw1-stories';
const TICK_MS = 60_000;

export type StoriesStatus = 'loading' | 'ready' | 'error';

// HW1 Stories: initial page + Pusher deltas + client-side expiry (MongoDB's TTL monitor
// deletes expired stories about once a minute and that deletion is not broadcast).
export function useStories() {
  const [stories, setStories] = useState<IncidentStory[]>([]);
  const [status, setStatus] = useState<StoriesStatus>('loading');
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const controller = new AbortController();
    fetchStories(controller.signal)
      .then((fresh) => {
        setStories((prev) => fresh.reduceRight(mergeStory, prev));
        setStatus('ready');
      })
      .catch(() => {
        if (!controller.signal.aborted) setStatus('error');
      });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const key = import.meta.env.VITE_PUSHER_KEY;
    if (!key) return;

    const pusher = new Pusher(key, { cluster: import.meta.env.VITE_PUSHER_CLUSTER });
    const channel = pusher.subscribe(CHANNEL);
    channel.bind('inserted', (raw: unknown) => {
      const parsed = IncidentStorySchema.safeParse(raw);
      if (parsed.success) setStories((prev) => mergeStory(prev, parsed.data));
    });

    return () => {
      channel.unbind_all();
      pusher.unsubscribe(CHANNEL);
      pusher.disconnect();
    };
  }, []);

  // Clock for expiry: one tick per minute, cleared on unmount.
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), TICK_MS);
    return () => window.clearInterval(timer);
  }, []);

  // Derived during render: no effect copies "visible stories" into state.
  const visible = useMemo(() => activeStories(stories, now), [stories, now]);

  const addStory = useCallback((doc: IncidentStory) => {
    setStories((prev) => mergeStory(prev, doc));
  }, []);

  // `now` is returned so the carousel can show "time left" without calling Date.now() in render.
  return { stories: visible, status, now, addStory };
}