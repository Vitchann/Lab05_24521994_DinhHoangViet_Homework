import mongoose from 'mongoose';

export const ROOM_LIST = Object.freeze([
  { roomId: 'community-appeal-hub', name: 'Community Appeal Hub', hashtag: '#JusticeForHimassTanVuu' },
  { roomId: 'hen-ho-nhung-khong-yeu', name: 'Hen Ho Nhung Khong Yeu', hashtag: 'Khiem & Huong Giang' },
]);
export const ROOM_IDS = Object.freeze(ROOM_LIST.map(({ roomId }) => roomId));

const roomSchema = new mongoose.Schema({
  roomId: { type: String, required: true, unique: true, enum: ROOM_IDS },
  name: { type: String, required: true, trim: true },
  hashtag: { type: String, required: true, trim: true },
}, { timestamps: true });

export const Room = mongoose.models.Room || mongoose.model('Room', roomSchema);
