import { Router } from 'express';
import mongoose from 'mongoose';
import { EvidenceReel } from '../models/EvidenceReel.js';

const router = Router();

// Reject malformed ids before Mongoose throws a CastError (which would become a 500).
function requireObjectId(req, res, next) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ error: 'Invalid reel id' });
  }
  next();
}

router.get('/api/v2/reels', async (_req, res) => {
  const reels = await EvidenceReel.find().sort({ createdAt: -1 }).lean();
  res.status(200).json(reels);
});

// Atomic $inc: one database operation, so concurrent clicks never lose an update.
// Express 5 forwards rejected promises to the error handler, so no try/catch is needed.
router.patch('/api/v2/reels/:id/endorse', requireObjectId, async (req, res) => {
  const updated = await EvidenceReel.findByIdAndUpdate(
    req.params.id,
    { $inc: { endorsements: 1 } },
    { new: true, runValidators: true }
  );

  if (!updated) {
    return res.status(404).json({ error: 'Reel not found' });
  }
  res.status(200).json(updated);
});

export default router;
