import { Schema, model, type InferSchemaType } from 'mongoose';

// HW1: incident story for the Stories carousel. Lives for 24 hours, then MongoDB's
// TTL monitor deletes it (expires: 0 = delete when expiresAt is reached).
export const STORY_LIFETIME_MS = 24 * 60 * 60 * 1000;

const StorySchema = new Schema(
  {
    authorUid: { type: String, required: true },
    username: { type: String, required: true, trim: true, maxlength: 60 },
    label: { type: String, required: true, trim: true, maxlength: 80 },
    mediaUrl: { type: String, required: true },
    expiresAt: { type: Date, required: true },
  },
  { timestamps: true, versionKey: false },
);

// TTL index: the TTL monitor runs about once a minute, so GET also filters expiresAt > now.
StorySchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
// Carousel query: newest first
StorySchema.index({ createdAt: -1 });

export type StoryDoc = InferSchemaType<typeof StorySchema>;
export const Story = model('Story', StorySchema);