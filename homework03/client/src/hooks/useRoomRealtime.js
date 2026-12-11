import { useEffect, useRef, useState } from 'react';
import Pusher from 'pusher-js';
import { auth } from '../lib/firebase.js';
import { useAppDispatch } from '../state/AppStateContext.jsx';

export function useRoomRealtime(user, roomId) {
  const dispatch = useAppDispatch();
  const clientRef = useRef(null);
  const [connectionState, setConnectionState] = useState('disconnected');

  useEffect(() => {
    if (!user || !import.meta.env.VITE_PUSHER_KEY || !import.meta.env.VITE_PUSHER_CLUSTER) return undefined;
    const client = new Pusher(import.meta.env.VITE_PUSHER_KEY, {
      cluster: import.meta.env.VITE_PUSHER_CLUSTER,
      channelAuthorization: {
        endpoint: `${import.meta.env.VITE_API_BASE_URL || ''}/api/pusher/auth`,
        transport: 'ajax',
        headersProvider: async () => ({ Authorization: `Bearer ${await auth.currentUser.getIdToken()}` }),
      },
    });
    clientRef.current = client;
    const onConnected = () => setConnectionState('connected');
    const onDisconnected = () => setConnectionState('disconnected');
    const onError = () => setConnectionState('reconnecting');
    client.connection.bind('connected', onConnected);
    client.connection.bind('disconnected', onDisconnected);
    client.connection.bind('error', onError);
    setConnectionState(client.connection.state);
    return () => {
      client.connection.unbind('connected', onConnected);
      client.connection.unbind('disconnected', onDisconnected);
      client.connection.unbind('error', onError);
      client.disconnect();
      if (clientRef.current === client) clientRef.current = null;
    };
  }, [user?.uid]);

  useEffect(() => {
    const client = clientRef.current;
    if (!client || !roomId) return undefined;
    const channel = client.subscribe(`private-room-${roomId}`);
    const onMessage = (message) => {
      if (message.roomId === roomId) dispatch({ type: 'message/received', message });
    };
    channel.bind('chat-message', onMessage);
    return () => {
      channel.unbind('chat-message', onMessage);
      client.unsubscribe(`private-room-${roomId}`);
    };
  }, [roomId, user?.uid, dispatch]);

  return connectionState;
}
