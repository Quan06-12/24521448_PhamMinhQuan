import { Schema, model, type InferSchemaType } from 'mongoose';

// Mongoose 8 Post schema (slides 12 & 25). Media bytes live on Cloudinary;
// MongoDB stores only the immutable CDN URL plus who posted it.
const PostSchema = new Schema(
  {
    authorUid: { type: String, required: true, index: true },
    username: { type: String, required: true, trim: true, maxlength: 60 },
    caption: { type: String, required: true, trim: true, maxlength: 500 },
    mediaUrl: { type: String, required: true },
  },
  { timestamps: true, versionKey: false },
);

// Feed query: Post.find().sort({ createdAt: -1 }).limit(20)
PostSchema.index({ createdAt: -1 });
// "My posts" query: Post.find({ authorUid }).sort({ createdAt: -1 })
PostSchema.index({ authorUid: 1, createdAt: -1 });

export type PostDoc = InferSchemaType<typeof PostSchema>;
export const Post = model('Post', PostSchema);