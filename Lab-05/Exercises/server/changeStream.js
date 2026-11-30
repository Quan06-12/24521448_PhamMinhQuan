import { Message } from './models/Message.js';
import { pusher } from './lib/pusher.js';

const NOT_REPLICA_SET = 40573; // "$changeStream stage is only supported on replica sets"
let resumeToken = null;
let retryMs = 1000;

// MongoDB insert → Pusher "new-message" on channel room-<roomId>.
export function startMessageStream() {
  if (!pusher) return;

  const stream = Message.watch([{ $match: { operationType: 'insert' } }], {
    ...(resumeToken && { resumeAfter: resumeToken }), // continue where we stopped
  });

  stream.on('change', async (change) => {
    resumeToken = change._id;
    retryMs = 1000;
    const doc = change.fullDocument;
    try {
      await pusher.trigger(`room-${doc.roomId}`, 'new-message', {
        _id: doc._id.toString(), // stable React key + client-side de-duplication
        roomId: doc.roomId,
        senderUid: doc.senderUid,
        senderName: doc.senderName,
        role: doc.role,
        text: doc.text,
        createdAt: doc.createdAt,
      });
    } catch (err) {
      console.error('[pusher] trigger failed:', err.message);
    }
  });

  stream.on('error', async (err) => {
    await stream.close().catch(() => {});
    if (err.code === NOT_REPLICA_SET) {
      console.error('[changeStream] MongoDB is not a replica set – use Atlas or mongod --replSet rs0');
      return; // retrying cannot fix a configuration problem
    }
    console.error(`[changeStream] ${err.message} – reopening in ${retryMs} ms`);
    setTimeout(startMessageStream, retryMs);
    retryMs = Math.min(retryMs * 2, 30_000); // exponential backoff, capped
  });

  console.log('[changeStream] watching messages');
}