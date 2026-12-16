import type { mongo } from 'mongoose';
import { POST_INSERTED, POSTS_CHANNEL, pusher } from './lib/pusher.js';
import { Post, type PostDoc } from './models/Post.js';

// Driver types come from Mongoose's `mongo` re-export (mongodb is not a direct dependency).
type PostWithId = PostDoc & { _id: { toString(): string } };
type InsertEvent = mongo.ChangeStreamInsertDocument<PostWithId>;

const NOT_REPLICA_SET = 40573; // "$changeStream stage is only supported on replica sets"
let stream: mongo.ChangeStream<PostWithId, InsertEvent> | null = null;
let resumeToken: mongo.ResumeToken | undefined;
let retryMs = 1000;

// MongoDB insert -> one Pusher event carrying ONLY the new post (delta), so clients merge it
// by _id instead of refetching /api/v2/posts (Ex 0.2 / Sprint 1 delta contract).
export function startPostStream(): void {
  stream = Post.watch<PostWithId, InsertEvent>(
    [{ $match: { operationType: 'insert' } }],
    resumeToken ? { resumeAfter: resumeToken } : {},
  );

  stream.on('change', async (change) => {
    resumeToken = change._id;
    retryMs = 1000;
    const doc = change.fullDocument;
    try {
      // Same shape as the client's PostSchema (Zod): string _id, ISO createdAt.
      await pusher.trigger(POSTS_CHANNEL, POST_INSERTED, {
        _id: doc._id.toString(),
        authorUid: doc.authorUid,
        username: doc.username,
        caption: doc.caption,
        mediaUrl: doc.mediaUrl,
        createdAt: doc.createdAt.toISOString(),
      });
    } catch (err) {
      console.error('[pusher] trigger failed:', err instanceof Error ? err.message : err);
    }
  });

  stream.on('error', async (err: Error & { code?: number }) => {
    await stream?.close().catch(() => {});
    if (err.code === NOT_REPLICA_SET) {
      console.error('[changeStream] MongoDB is not a replica set: use Atlas or mongod --replSet');
      return; // retrying cannot fix a configuration problem
    }
    console.error(`[changeStream] ${err.message} - reopening in ${retryMs} ms`);
    setTimeout(startPostStream, retryMs);
    retryMs = Math.min(retryMs * 2, 30_000); // exponential backoff, capped at 30 s
  });

  console.log('[changeStream] watching posts -> Pusher "posts"/"inserted"');
}

export async function stopPostStream(): Promise<void> {
  await stream?.close().catch(() => {});
  stream = null;
}