import { Message } from '../models/Message.js';
import { ROOM_LIST, ROOM_IDS } from '../models/Room.js';

export function listRooms() {
  return ROOM_LIST.map((room) => ({ ...room }));
}

export function isAllowedRoom(roomId) {
  return ROOM_IDS.includes(roomId);
}

export async function listMessages(roomId, page, limit) {
  const [items, total] = await Promise.all([
    Message.find({ roomId }).sort({ createdAt: -1, _id: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    Message.countDocuments({ roomId }),
  ]);
  return { items: items.reverse(), page, limit, total, totalPages: Math.ceil(total / limit) };
}

export async function createMessage({ roomId, text, user }) {
  const message = await Message.create({ roomId, text, senderUid: user.uid, senderName: user.name, role: user.role });
  return message.toObject();
}
