import { describe, expect, it } from 'vitest';
import { checkFile, MAX_BYTES } from '../lib/uploadGuard';
import { mergePost } from '../hooks/useSocialFeed';
import { PostSchema, type Post } from '../types/post';

const post = (id: string): Post => ({
  _id: id,
  authorUid: 'uid-1',
  username: 'ABCD',
  caption: 'evidence',
  mediaUrl: 'https://res.cloudinary.com/demo/image/upload/v1/lab6-hw1/uid-1/posts/a.png',
  createdAt: '2026-12-13T14:51:00.000Z',
  verifyCount: 0,
  verifiedByMe: false,
});

describe('mergePost (Pusher delta merge, Ex 0.2)', () => {
  it('prepends a new post', () => {
    expect(mergePost([post('a')], post('b')).map((p) => p._id)).toEqual(['b', 'a']);
  });

  it('ignores a post whose _id is already in the feed (optimistic + Pusher copy)', () => {
    const feed = [post('a')];
    expect(mergePost(feed, post('a'))).toBe(feed);
  });
});

describe('checkFile (client upload guard)', () => {
  const file = (type: string, size: number) => new File([new Uint8Array(size)], 'x', { type });

  it('accepts a small png', () => expect(checkFile(file('image/png', 10))).toBeNull());
  it('rejects gif', () => expect(checkFile(file('image/gif', 10))).toMatch(/JPEG, PNG or WebP/));
  it('rejects files over 5 MB', () => expect(checkFile(file('image/png', MAX_BYTES + 1))).toMatch(/5 MB/));
  it('rejects a missing file', () => expect(checkFile(null)).toMatch(/Choose an image/));
});

describe('PostSchema (runtime contract)', () => {
  it('accepts a valid post', () => expect(PostSchema.safeParse(post('a')).success).toBe(true));
  it('rejects a post without https media URL', () =>
    expect(PostSchema.safeParse({ ...post('a'), mediaUrl: 'not a url' }).success).toBe(false));
});