import { Message } from './models/Message.js';
import { pusher } from './lib/pusher.js';

const NOT_REPLICA_SET = 40573;
const streams = new Map(); // roomId -> active change stream

// One change stream per room, scoped in the pipeline itself:
// MongoDB only sends this room's inserts, and each room recovers independently.
function watchRoom(roomId, state = { resumeToken: null, retryMs: 1000 }) {
  const pipeline = [{ $match: { operationType: 'insert', 'fullDocument.roomId': roomId } }];
  const stream = Message.watch(pipeline, state.resumeToken ? { resumeAfter: state.resumeToken } : {});
  streams.set(roomId, stream);

  stream.on('change', async (change) => {
    state.resumeToken = change._id;
    state.retryMs = 1000;
    const doc = change.fullDocument;
    try {
      await pusher.trigger(`room-${roomId}`, 'new-message', {
        _id: doc._id.toString(),
        roomId,
        senderUid: doc.senderUid,
        senderName: doc.senderName,
        text: doc.text,
        createdAt: doc.createdAt,
      });
    } catch (err) {
      console.error(`[pusher:${roomId}] trigger failed: ${err.message}`);
    }
  });

  stream.on('error', async (err) => {
    await stream.close().catch(() => {});
    streams.delete(roomId);
    if (err.code === NOT_REPLICA_SET) {
      console.error('[changeStream] MongoDB is not a replica set – use Atlas or mongod --replSet rs0');
      return;
    }
    console.error(`[changeStream:${roomId}] ${err.message} – reopening in ${state.retryMs} ms`);
    setTimeout(() => watchRoom(roomId, state), state.retryMs);
    state.retryMs = Math.min(state.retryMs * 2, 30_000); // exponential backoff, capped
  });

  console.log(`[changeStream:${roomId}] watching`);
}

export function startRoomStreams(roomIds) {
  if (!pusher) return;
  roomIds.forEach((id) => watchRoom(id));
}

export async function stopRoomStreams() {
  await Promise.all([...streams.values()].map((s) => s.close().catch(() => {})));
  streams.clear();
}