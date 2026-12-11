import mongoose from 'mongoose';
import { ROOM_IDS } from '../data/rooms.js';

const messageSchema = new mongoose.Schema(
  {
    roomId: { type: String, required: true, enum: ROOM_IDS },
    senderUid: { type: String, required: true },
    senderName: { type: String, required: true, trim: true, maxlength: 80 },
    text: { type: String, required: true, trim: true, minlength: 1, maxlength: 500 },
  },
  { timestamps: true }
);

// History query: newest messages of one room.
messageSchema.index({ roomId: 1, createdAt: -1 });

export const Message = mongoose.model('Message', messageSchema);