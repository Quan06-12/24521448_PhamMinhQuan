import { Schema, model, type InferSchemaType } from 'mongoose';

// Mongoose 8 Post schema (HW1 contract). Media bytes live on Cloudinary;
// MongoDB stores only the CDN URL, who posted it and who verified it.
const PostSchema = new Schema(
  {
    authorUid: { type: String, required: true, index: true },
    username: { type: String, required: true, trim: true, maxlength: 60 },
    caption: { type: String, required: true, trim: true, maxlength: 500 },
    mediaUrl: { type: String, required: true },
    // HW1: Firebase uids of users who verified this evidence. A set (via $addToSet / $pull),
    // so one user counts once. Never sent to the browser; only its size is.
    verifiedBy: { type: [String], default: [] },
  },
  { timestamps: true, versionKey: false },
);

// Feed query: newest first
PostSchema.index({ createdAt: -1 });
// "My posts" query: Post.find({ authorUid }).sort({ createdAt: -1 })
PostSchema.index({ authorUid: 1, createdAt: -1 });

export type PostDoc = InferSchemaType<typeof PostSchema>;
export const Post = model('Post', PostSchema);