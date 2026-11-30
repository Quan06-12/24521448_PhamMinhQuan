import mongoose from 'mongoose';

// Rooms are a fixed list so a client cannot create arbitrary channels.
export const ROOMS = ['appeal-hub', 'hen-ho'];

const messageSchema = new mongoose.Schema(
  {
    roomId: { type: String, required: true, enum: ROOMS, index: true },
    senderUid: { type: String, required: true },
    senderName: { type: String, required: true, trim: true, maxlength: 80 },
    role: { type: String, enum: ['member', 'moderator', 'agent'], default: 'member' },
    text: { type: String, required: true, trim: true, minlength: 1, maxlength: 500 },
  },
  { timestamps: true }
);

// History query: newest messages of one room.
messageSchema.index({ roomId: 1, createdAt: -1 });

export const Message = mongoose.model('Message', messageSchema);