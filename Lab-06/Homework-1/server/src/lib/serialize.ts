import type { Types } from 'mongoose';

// One JSON shape for a post everywhere (REST + Pusher) = the client's PostSchema (Zod).
// verifiedBy (list of uids) is reduced to a count plus "did the current user verify it".
export interface PostJson {
  _id: string;
  authorUid: string;
  username: string;
  caption: string;
  mediaUrl: string;
  createdAt: string;
  verifyCount: number;
  verifiedByMe: boolean;
}

interface PostLike {
  _id: Types.ObjectId | { toString(): string };
  authorUid: string;
  username: string;
  caption: string;
  mediaUrl: string;
  createdAt: Date;
  verifiedBy?: string[] | null;
}

export function toPostJson(doc: PostLike, viewerUid?: string): PostJson {
  const verifiedBy = doc.verifiedBy ?? [];
  return {
    _id: doc._id.toString(),
    authorUid: doc.authorUid,
    username: doc.username,
    caption: doc.caption,
    mediaUrl: doc.mediaUrl,
    createdAt: doc.createdAt.toISOString(),
    verifyCount: verifiedBy.length,
    verifiedByMe: viewerUid ? verifiedBy.includes(viewerUid) : false,
  };
}

export interface StoryJson {
  _id: string;
  username: string;
  label: string;
  mediaUrl: string;
  createdAt: string;
  expiresAt: string;
}

interface StoryLike {
  _id: Types.ObjectId | { toString(): string };
  username: string;
  label: string;
  mediaUrl: string;
  createdAt: Date;
  expiresAt: Date;
}

export function toStoryJson(doc: StoryLike): StoryJson {
  return {
    _id: doc._id.toString(),
    username: doc.username,
    label: doc.label,
    mediaUrl: doc.mediaUrl,
    createdAt: doc.createdAt.toISOString(),
    expiresAt: doc.expiresAt.toISOString(),
  };
}