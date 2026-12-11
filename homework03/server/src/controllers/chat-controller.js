import { createMessage, isAllowedRoom, listMessages, listRooms } from '../services/message-service.js';

function parsePage(value, fallback, max) {
  if (value === undefined) return fallback;
  if (!/^\d+$/.test(value)) return null;
  const parsed = Number(value);
  return parsed >= 1 && parsed <= max ? parsed : null;
}

export function createChatController({ pusher }) {
  return {
    rooms(_request, response) {
      response.json({ items: listRooms() });
    },
    async history(request, response) {
      const { roomId } = request.params;
      if (!isAllowedRoom(roomId)) return response.status(404).json({ error: { code: 'ROOM_NOT_FOUND', message: 'Room not found.' } });
      if (Object.keys(request.query).some((key) => !['page', 'limit'].includes(key))) return response.status(400).json({ error: { code: 'INVALID_QUERY', message: 'Unsupported query parameter.' } });
      const page = parsePage(request.query.page, 1, 1000000);
      const limit = parsePage(request.query.limit, 50, 100);
      if (!page || !limit) return response.status(400).json({ error: { code: 'INVALID_QUERY', message: 'page and limit are out of range.' } });
      response.json(await listMessages(roomId, page, limit));
    },
    async send(request, response) {
      const { roomId } = request.params;
      if (!isAllowedRoom(roomId)) return response.status(404).json({ error: { code: 'ROOM_NOT_FOUND', message: 'Room not found.' } });
      const body = request.body;
      if (!body || Object.getPrototypeOf(body) !== Object.prototype || Object.keys(body).some((key) => key !== 'text')) {
        return response.status(400).json({ error: { code: 'INVALID_BODY', message: 'Only a text field is accepted.' } });
      }
      if (typeof body.text !== 'string' || !body.text.trim() || body.text.trim().length > 2000) {
        return response.status(400).json({ error: { code: 'INVALID_TEXT', message: 'Message text must be 1 to 2000 characters.' } });
      }
      const item = await createMessage({ roomId, text: body.text.trim(), user: request.user });
      response.status(201).json({ item });
    },
    async authorizePusher(request, response) {
      const { socket_id: socketId, channel_name: channelName } = request.body || {};
      const match = /^private-room-(.+)$/.exec(channelName || '');
      if (!socketId || !match || !isAllowedRoom(match[1]) || Object.keys(request.body || {}).some((key) => !['socket_id', 'channel_name'].includes(key))) {
        return response.status(403).json({ error: { code: 'CHANNEL_FORBIDDEN', message: 'This private channel is not available.' } });
      }
      response.json(pusher.authenticate(socketId, channelName));
    },
  };
}
