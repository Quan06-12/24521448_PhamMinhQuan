import type { mongo } from 'mongoose';
import {
  POST_INSERTED,
  POST_VERIFIED,
  POSTS_CHANNEL,
  pusher,
  STORIES_CHANNEL,
  STORY_INSERTED,
} from './lib/pusher.js';
import { toPostJson, toStoryJson } from './lib/serialize.js';
import { Post, type PostDoc } from './models/Post.js';
import { Story, type StoryDoc } from './models/Story.js';

type WithId<T> = T & { _id: { toString(): string } };
type AnyChange = mongo.ChangeStreamDocument<mongo.Document>;
type Stream = mongo.ChangeStream<mongo.Document, AnyChange>;
type Open = (pipeline: mongo.Document[], options: mongo.ChangeStreamOptions) => Stream;

const NOT_REPLICA_SET = 40573; // "$changeStream stage is only supported on replica sets"
const streams = new Set<Stream>();

// One resumable Change Stream with exponential-backoff reopen (same pattern as EX1),
// reused for the posts and the stories collections.
function watchResumable(
  name: string,
  watch: Open,
  pipeline: mongo.Document[],
  options: mongo.ChangeStreamOptions,
  onChange: (change: AnyChange) => Promise<void>,
): void {
  let resumeToken: mongo.ResumeToken | undefined;
  let retryMs = 1000;

  const open = () => {
    const stream = watch(pipeline, resumeToken ? { ...options, resumeAfter: resumeToken } : options);
    streams.add(stream);

    stream.on('change', (change: AnyChange) => {
      resumeToken = change._id;
      retryMs = 1000;
      onChange(change).catch((err: unknown) => {
        console.error(`[pusher] ${name} trigger failed:`, err instanceof Error ? err.message : err);
      });
    });

    stream.on('error', async (err: Error & { code?: number }) => {
      streams.delete(stream);
      await stream.close().catch(() => {});
      if (err.code === NOT_REPLICA_SET) {
        console.error('[changeStream] MongoDB is not a replica set: use Atlas or mongod --replSet');
        return; // retrying cannot fix a configuration problem
      }
      console.error(`[changeStream] ${name}: ${err.message} - reopening in ${retryMs} ms`);
      setTimeout(open, retryMs);
      retryMs = Math.min(retryMs * 2, 30_000);
    });
  };

  open();
  console.log(`[changeStream] watching ${name}`);
}

// Posts: insert -> full post delta; update of verifiedBy -> { _id, verifyCount } delta only
// (the uid list never leaves the server; verifiedByMe is per viewer, so it is not broadcast).
function watchPosts(): void {
  watchResumable(
    'posts',
    (p, o) => Post.watch<mongo.Document, AnyChange>(p, o),
    [{ $match: { operationType: { $in: ['insert', 'update'] } } }],
    { fullDocument: 'updateLookup' },
    async (change) => {
      if (change.operationType === 'insert') {
        const doc = change.fullDocument as WithId<PostDoc>;
        await pusher.trigger(POSTS_CHANNEL, POST_INSERTED, toPostJson(doc));
        return;
      }
      if (change.operationType !== 'update' || !change.fullDocument) return;
      const fields = Object.keys(change.updateDescription.updatedFields ?? {});
      const touchedVerify = fields.some((f) => f.startsWith('verifiedBy'));
      if (!touchedVerify) return;
      const doc = change.fullDocument as WithId<PostDoc>;
      await pusher.trigger(POSTS_CHANNEL, POST_VERIFIED, {
        _id: doc._id.toString(),
        verifyCount: doc.verifiedBy.length,
      });
    },
  );
}

// Stories: insert -> full story delta. TTL deletions are not broadcast; clients drop
// expired stories themselves using expiresAt.
function watchStories(): void {
  watchResumable(
    'stories',
    (p, o) => Story.watch<mongo.Document, AnyChange>(p, o),
    [{ $match: { operationType: 'insert' } }],
    {},
    async (change) => {
      if (change.operationType !== 'insert') return;
      const doc = change.fullDocument as WithId<StoryDoc>;
      await pusher.trigger(STORIES_CHANNEL, STORY_INSERTED, toStoryJson(doc));
    },
  );
}

export function startChangeStreams(): void {
  watchPosts();
  watchStories();
}

export async function stopChangeStreams(): Promise<void> {
  await Promise.all([...streams].map((s) => s.close().catch(() => {})));
  streams.clear();
}