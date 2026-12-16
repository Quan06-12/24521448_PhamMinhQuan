import { describe, expect, it } from 'vitest';
import { activeStories, applyVerifyCount, mergeStory, patchVerify, reconcileFeed } from '../lib/feedState';
import { timeLeft } from '../lib/time';
import type { Post } from '../types/post';
import type { IncidentStory } from '../types/story';

const post = (id: string, verifyCount = 0, verifiedByMe = false): Post => ({
  _id: id,
  authorUid: 'uid-1',
  username: 'ABCD',
  caption: 'evidence',
  mediaUrl: `https://res.cloudinary.com/demo/image/upload/v1/lab6-hw1/uid-1/posts/${id}.png`,
  createdAt: '2026-12-16T05:00:00.000Z',
  verifyCount,
  verifiedByMe,
});

const NOW = Date.parse('2026-12-16T05:00:00.000Z');
const HOUR = 3_600_000;

const story = (id: string, createdOffsetMs: number, expiresOffsetMs: number): IncidentStory => ({
  _id: id,
  username: 'ABCD',
  label: `story ${id}`,
  mediaUrl: `https://res.cloudinary.com/demo/image/upload/v1/lab6-hw1/uid-1/stories/${id}.png`,
  createdAt: new Date(NOW + createdOffsetMs).toISOString(),
  expiresAt: new Date(NOW + expiresOffsetMs).toISOString(),
});

describe('reconcileFeed (refetch after sign-in)', () => {
  it('takes server values for known posts and keeps posts that arrived meanwhile on top', () => {
    const prev = [post('new'), post('a', 1, false)];
    const fresh = [post('a', 1, true), post('b')];
    const result = reconcileFeed(prev, fresh);
    expect(result.map((p) => p._id)).toEqual(['new', 'a', 'b']);
    expect(result[1]?.verifiedByMe).toBe(true);
  });
});

describe('applyVerifyCount (Pusher "verified" delta)', () => {
  it('updates only the count of the matching post and keeps verifiedByMe', () => {
    const result = applyVerifyCount([post('a', 1, true), post('b')], { _id: 'a', verifyCount: 2 });
    expect(result[0]).toMatchObject({ verifyCount: 2, verifiedByMe: true });
    expect(result[1]?.verifyCount).toBe(0);
  });

  it('returns the same array for an unknown post or an unchanged count (no re-render)', () => {
    const feed = [post('a', 1)];
    expect(applyVerifyCount(feed, { _id: 'zzz', verifyCount: 5 })).toBe(feed);
    expect(applyVerifyCount(feed, { _id: 'a', verifyCount: 1 })).toBe(feed);
  });
});

describe('patchVerify (optimistic update and rollback)', () => {
  it('sets the viewer state and never goes below zero', () => {
    expect(patchVerify([post('a', 0)], 'a', false, -1)[0]).toMatchObject({ verifyCount: 0, verifiedByMe: false });
    expect(patchVerify([post('a', 0)], 'a', true, 1)[0]).toMatchObject({ verifyCount: 1, verifiedByMe: true });
  });
});

describe('mergeStory / activeStories (24-hour carousel)', () => {
  it('keeps newest first and drops duplicates', () => {
    const older = story('old', -2 * HOUR, 22 * HOUR);
    const newer = story('new', -HOUR, 23 * HOUR);
    const list = mergeStory([older], newer);
    expect(list.map((s) => s._id)).toEqual(['new', 'old']);
    expect(mergeStory(list, newer)).toBe(list);
  });

  it('hides a story once expiresAt has passed', () => {
    const list = [story('live', -HOUR, HOUR), story('gone', -25 * HOUR, -HOUR)];
    expect(activeStories(list, NOW).map((s) => s._id)).toEqual(['live']);
  });
});

describe('timeLeft', () => {
  it('formats hours, minutes and expired', () => {
    expect(timeLeft(new Date(NOW + 5 * HOUR + 59_000).toISOString(), NOW)).toBe('5h left');
    expect(timeLeft(new Date(NOW + 45 * 60_000).toISOString(), NOW)).toBe('45m left');
    expect(timeLeft(new Date(NOW - 1).toISOString(), NOW)).toBe('expiring');
  });
});