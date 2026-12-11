import { Router } from 'express';
import { EvidenceReel } from '../models/EvidenceReel.js';
import { CommunityAppeal } from '../models/CommunityAppeal.js';
import { verifyFirebaseToken } from '../middleware/verifyFirebaseToken.js';
import { appealInput } from '../lib/appealSchema.js';
import { checkInjection, sanitizeText } from '../lib/injectionGuard.js';
import { banTimelineReport, telemetryReport } from '../lib/telemetry.js';

const router = Router();

// Stage a draft appeal. Validation order: schema → sanitize → injection guard → reel exists.
router.post('/api/v2/appeals', verifyFirebaseToken, async (req, res) => {
  const parsed = appealInput.safeParse(req.body ?? {});
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid appeal', issues: parsed.error.issues.map((i) => i.message) });
  }

  const summary = sanitizeText(parsed.data.summary);
  const guard = checkInjection(summary);
  if (!guard.ok) return res.status(422).json({ error: `Rejected: ${guard.reason}` });

  const reel = await EvidenceReel.findById(parsed.data.reelId).lean();
  if (!reel) return res.status(404).json({ error: 'Reel not found' });

  const t = telemetryReport(reel);
  const b = banTimelineReport(reel);
  const appeal = await CommunityAppeal.create({
    reelId: reel._id,
    authorUid: req.user.uid,
    authorName: req.user.name || req.user.email || 'Anonymous',
    createdBy: parsed.data.createdBy,
    summary,
    evidence: {
      fps: t.fps,
      verticalRecoilDeg: t.verticalRecoilDeg,
      syncOffsetMs: t.syncOffsetMs,
      fpsStability: t.fpsStability,
      minutesBeforeBan: b.minutesBeforeBan,
    },
  });
  res.status(201).json(appeal);
});

router.get('/api/v2/appeals/mine', verifyFirebaseToken, async (req, res) => {
  const list = await CommunityAppeal.find({ authorUid: req.user.uid }).sort({ createdAt: -1 }).limit(20).lean();
  res.status(200).json(list);
});

export default router;