import mongoose from 'mongoose';

export const PLAYERS = ['Himass', 'TanVuu'];
export const STAGES = ['Qualifier', 'Group Stage', 'Playoffs', 'Grand Final'];
export const ZONES = ['VN', 'SEA', 'KR'];

// Telemetry recorded from the 60fps handcam POV.
const telemetrySchema = new mongoose.Schema(
  {
    fps: { type: Number, required: true, min: 0, max: 240 },
    verticalRecoilDeg: { type: Number, required: true, min: 0, max: 90 },
    syncOffsetMs: { type: Number, required: true, default: 0 },
  },
  { _id: false }
);

const evidenceReelSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 120 },
    playerTag: { type: String, required: true, enum: PLAYERS },
    stage: { type: String, required: true, enum: STAGES },
    zone: { type: String, required: true, enum: ZONES },
    videoUrl: { type: String, required: true },
    recordedAt: { type: Date, required: true },
    telemetry: { type: telemetrySchema, required: true },
    endorsements: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true }
);

evidenceReelSchema.index({ playerTag: 1, stage: 1, recordedAt: -1 });

export const EvidenceReel = mongoose.model('EvidenceReel', evidenceReelSchema);