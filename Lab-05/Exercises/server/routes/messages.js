import { Router } from 'express';
import { Message, ROOMS } from '../models/Message.js';
import { verifyFirebaseToken } from '../middleware/verifyFirebaseToken.js';

const router = Router();

function requireRoom(req, res, next) {
  if (!ROOMS.includes(req.params.roomId)) {
    return res.status(404).json({ error: 'Room not found' });
  }
  next();
}

// Public read: last 50 messages, oldest first for display.
router.get('/api/v2/rooms/:roomId/messages', requireRoom, async (req, res) => {
  const latest = await Message.find({ roomId: req.params.roomId })
    .sort({ createdAt: -1 })
    .limit(50)
    .lean();
  res.status(200).json(latest.reverse());
});

// Authenticated write. Identity comes from the verified token, never from the body.
router.post('/api/v2/rooms/:roomId/messages', requireRoom, verifyFirebaseToken, async (req, res) => {
  const text = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
  if (!text || text.length > 500) {
    return res.status(400).json({ error: 'text must be 1–500 characters' });
  }

  const doc = await Message.create({
    roomId: req.params.roomId,
    senderUid: req.user.uid,
    senderName: req.user.name || req.user.email || 'Anonymous',
    role: req.body?.role === 'agent' ? 'agent' : 'member',
    text,
  });

  // The change stream broadcasts it; the response lets the sender render it immediately.
  res.status(201).json(doc);
});

export default router;