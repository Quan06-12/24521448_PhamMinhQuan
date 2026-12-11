import mongoose from 'mongoose';

const appealSchema = new mongoose.Schema(
  {
    reelId: { type: mongoose.Schema.Types.ObjectId, ref: 'EvidenceReel', required: true, index: true },
    authorUid: { type: String, required: true, index: true },
    authorName: { type: String, required: true, maxlength: 80 },
    createdBy: { type: String, enum: ['human', 'agent'], required: true },
    summary: { type: String, required: true, minlength: 20, maxlength: 600 },
    // Evidence is copied from the database on the server, never accepted from the request.
    evidence: {
      fps: Number,
      verticalRecoilDeg: Number,
      syncOffsetMs: Number,
      fpsStability: String,
      minutesBeforeBan: Number,
    },
    status: { type: String, enum: ['draft'], default: 'draft' }, // staged only; humans submit later
  },
  { timestamps: true }
);

export const CommunityAppeal = mongoose.model('CommunityAppeal', appealSchema);