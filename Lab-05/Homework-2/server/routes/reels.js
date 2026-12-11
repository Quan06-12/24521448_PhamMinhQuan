import { Router } from 'express';
import mongoose from 'mongoose';
import { EvidenceReel, PLAYERS, STAGES } from '../models/EvidenceReel.js';
import { AppealSignature } from '../models/AppealSignature.js';
import { verifyFirebaseToken } from '../middleware/verifyFirebaseToken.js';
import { voterHash } from '../lib/voterHash.js';
import { CASE_FILE } from '../data/caseTimeline.js';
import { banTimelineReport, telemetryReport } from '../lib/telemetry.js';
import { rateLimit } from '../lib/rateLimit.js';

const router = Router();
const readLimit = rateLimit({ limit: 100, windowMs: 60_000 }); // Slide 31: 100 req/min for read tools

function requireObjectId(req, res, next) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ error: 'Invalid reel id' });
  }
  next();
}

// Optional server-side filters, validated against the enums.
router.get('/api/v2/reels', readLimit, async (req, res) => {
  const { player, stage } = req.query;
  if (player && !PLAYERS.includes(player)) return res.status(400).json({ error: 'Unknown player' });
  if (stage && !STAGES.includes(stage)) return res.status(400).json({ error: 'Unknown stage' });

  const filter = { ...(player && { playerTag: player }), ...(stage && { stage }) };
  const reels = await EvidenceReel.find(filter).sort({ recordedAt: -1 }).lean();
  res.status(200).json(reels);
});

router.get('/api/v2/case', readLimit, (_req, res) => {
  res.status(200).json(CASE_FILE);
});

// Read tools for agents (WebMCP queryEvidenceTelemetry / compareBanTimeline).
router.get('/api/v2/reels/:id/telemetry', readLimit, requireObjectId, async (req, res) => {
  const reel = await EvidenceReel.findById(req.params.id).lean();
  if (!reel) return res.status(404).json({ error: 'Reel not found' });
  res.status(200).json(telemetryReport(reel));
});

router.get('/api/v2/reels/:id/ban-timeline', readLimit, requireObjectId, async (req, res) => {
  const reel = await EvidenceReel.findById(req.params.id).lean();
  if (!reel) return res.status(404).json({ error: 'Reel not found' });
  res.status(200).json(banTimelineReport(reel));
});

// Idempotent endorsement: insert signature + atomic $inc in ONE transaction.
// Either both happen or neither does, so the counter always equals the signature count.
async function signReel(req, res) {
  const reelId = req.params.id;
  const hash = voterHash(req.user.uid);
  const session = await mongoose.startSession();

  try {
    let updated = null;
    await session.withTransaction(async () => {
      updated = await EvidenceReel.findByIdAndUpdate(
        reelId,
        { $inc: { endorsements: 1 } },
        { new: true, session }
      );
      if (!updated) return; // reel missing: nothing to sign
      await AppealSignature.create([{ reelId, voterHash: hash }], { session });
    });

    if (!updated) return res.status(404).json({ error: 'Reel not found' });
    return res.status(201).json(updated);
  } catch (err) {
    if (err.code === 11000) {
      // Duplicate signature: the transaction rolled back the $inc, counter unchanged.
      return res.status(409).json({ error: 'Already endorsed by this voter' });
    }
    throw err; // Express 5 forwards to the global error handler
  } finally {
    await session.endSession();
  }
}

// Slide 30 contract (POST /signatures) and Homework 1 brief (PATCH /endorse) share one handler.
router.post('/api/v2/reels/:id/signatures', requireObjectId, verifyFirebaseToken, signReel);
router.patch('/api/v2/reels/:id/endorse', requireObjectId, verifyFirebaseToken, signReel);

export default router;