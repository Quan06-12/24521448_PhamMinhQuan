import { Router } from 'express';
import { Message } from '../models/Message.js';
import { ROOMS, ROOM_IDS } from '../data/rooms.js';
import { verifyFirebaseToken } from '../middleware/verifyFirebaseToken.js';
import { cleanText } from '../lib/text.js';

const router = Router();

function requireRoom(req, res, next) {
  if (!ROOM_IDS.includes(req.params.roomId)) {
    return res.status(404).json({ error: 'Room not found' });
  }
  next();
}

router.get('/api/v2/rooms', (_req, res) => {
  res.status(200).json(ROOMS);
});

// Public read: last 50 messages of one room, oldest first for display.
router.get('/api/v2/rooms/:roomId/messages', requireRoom, async (req, res) => {
  const latest = await Message.find({ roomId: req.params.roomId }).sort({ createdAt: -1 }).limit(50).lean();
  res.status(200).json(latest.reverse());
});

// Zero-leak boundary: the token guard runs BEFORE any MongoDB write (401 otherwise).
router.post('/api/v2/rooms/:roomId/messages', requireRoom, verifyFirebaseToken, async (req, res) => {
  const text = cleanText(req.body?.text);
  if (!text || text.length > 500) {
    return res.status(400).json({ error: 'text must be 1–500 characters' });
  }

  const doc = await Message.create({
    roomId: req.params.roomId,
    senderUid: req.user.uid, // identity comes from the verified token, never from the body
    senderName: req.user.name || req.user.email || 'Anonymous',
    text,
  });
  res.status(201).json(doc);
});

export default router;