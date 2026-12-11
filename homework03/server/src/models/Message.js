import mongoose from 'mongoose';
import { ROOM_IDS } from './Room.js';

const messageSchema = new mongoose.Schema({
  roomId: { type: String, required: true, enum: ROOM_IDS, index: true },
  senderUid: { type: String, required: true, trim: true, maxlength: 128 },
  senderName: { type: String, required: true, trim: true, maxlength: 100 },
  role: { type: String, required: true, enum: ['member', 'admin'], default: 'member' },
  text: { type: String, required: true, trim: true, minlength: 1, maxlength: 2000 },
}, { timestamps: true });
messageSchema.index({ roomId: 1, createdAt: -1, _id: -1 });
messageSchema.index({ createdAt: 1 });

export const Message = mongoose.models.Message || mongoose.model('Message', messageSchema);
