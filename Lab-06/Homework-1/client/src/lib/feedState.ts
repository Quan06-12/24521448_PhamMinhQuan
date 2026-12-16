import type { Post, VerifiedDelta } from '../types/post';
import type { IncidentStory } from '../types/story';

// Pure state helpers for the feed and the stories carousel (unit-tested, no React here).

// Prepend a post unless its _id is already in the list (optimistic copy + Pusher copy = one card).
export function mergePost(prev: Post[], doc: Post): Post[] {
  return prev.some((p) => p._id === doc._id) ? prev : [doc, ...prev];
}

// Replace the list with a fresh server page, but keep posts that arrived over Pusher while the
// request was in flight (they are newer than the page and not in it yet).
export function reconcileFeed(prev: Post[], fresh: Post[]): Post[] {
  const freshIds = new Set(fresh.map((p) => p._id));
  const arrivedMeanwhile = prev.filter((p) => !freshIds.has(p._id));
  return [...arrivedMeanwhile, ...fresh];
}

// Apply a "verified" delta: new count for everyone; verifiedByMe stays as it is for this viewer.
// Returns the same array when nothing changes, so React can skip the re-render.
export function applyVerifyCount(prev: Post[], delta: VerifiedDelta): Post[] {
  const target = prev.find((p) => p._id === delta._id);
  if (!target || target.verifyCount === delta.verifyCount) return prev;
  return prev.map((p) => (p._id === delta._id ? { ...p, verifyCount: delta.verifyCount } : p));
}

// Set this viewer's verify state locally (optimistic update or rollback).
export function patchVerify(prev: Post[], id: string, verifiedByMe: boolean, verifyCount: number): Post[] {
  return prev.map((p) => (p._id === id ? { ...p, verifiedByMe, verifyCount: Math.max(0, verifyCount) } : p));
}

// Newest first, no duplicates (REST page + Pusher delta + own optimistic copy).
export function mergeStory(prev: IncidentStory[], doc: IncidentStory): IncidentStory[] {
  if (prev.some((s) => s._id === doc._id)) return prev;
  return [doc, ...prev].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

// Stories still inside their 24-hour window at time `now` (ms since epoch).
export function activeStories(stories: IncidentStory[], now: number): IncidentStory[] {
  return stories.filter((s) => Date.parse(s.expiresAt) > now);
}