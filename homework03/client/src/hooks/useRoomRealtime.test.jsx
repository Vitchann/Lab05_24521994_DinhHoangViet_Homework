import { StrictMode } from 'react';
import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AppProvider, useAppDispatch, useAppState } from '../state/AppStateContext.jsx';
import { useRoomRealtime } from './useRoomRealtime.js';

const mocks = vi.hoisted(() => ({ clients: [] }));
vi.mock('pusher-js', () => ({ default: class FakePusher {
  constructor() {
    this.connection = { state: 'connected', handlers: new Map(), bind: (event, fn) => this.connection.handlers.set(event, fn), unbind: (event) => this.connection.handlers.delete(event) };
    this.channels = new Map();
    this.disconnect = vi.fn();
    this.unsubscribe = vi.fn((name) => this.channels.delete(name));
    this.subscribe = vi.fn((name) => {
      const channel = { handlers: new Map(), bind(event, fn) { this.handlers.set(event, fn); }, unbind(event) { this.handlers.delete(event); } };
      this.channels.set(name, channel);
      return channel;
    });
    mocks.clients.push(this);
  }
} }));

function wrapper({ children }) { return <AppProvider>{children}</AppProvider>; }

beforeEach(() => {
  mocks.clients.length = 0;
  vi.stubEnv('VITE_PUSHER_KEY', 'public-test-key');
  vi.stubEnv('VITE_PUSHER_CLUSTER', 'test-cluster');
});

describe('useRoomRealtime', () => {
  it('keeps one client while switching the private room subscription, then cleans up', () => {
    const { result, rerender, unmount } = renderHook(({ roomId }) => {
      const dispatch = useAppDispatch();
      const state = useAppState();
      const connection = useRoomRealtime({ uid: 'member-1' }, roomId);
      return { state, connection };
    }, { initialProps: { roomId: 'community-appeal-hub' }, wrapper });

    expect(mocks.clients).toHaveLength(1);
    const client = mocks.clients[0];
    expect(client.channels.has('private-room-community-appeal-hub')).toBe(true);
    rerender({ roomId: 'hen-ho-nhung-khong-yeu' });
    expect(mocks.clients).toHaveLength(1);
    expect(client.unsubscribe).toHaveBeenCalledWith('private-room-community-appeal-hub');
    expect(client.channels.has('private-room-hen-ho-nhung-khong-yeu')).toBe(true);

    const onMessage = client.channels.get('private-room-hen-ho-nhung-khong-yeu').handlers.get('chat-message');
    act(() => onMessage({ _id: 'm1', roomId: 'hen-ho-nhung-khong-yeu', senderName: 'Person' }));
    expect(result.current.state.messagesByRoom['hen-ho-nhung-khong-yeu']).toHaveLength(1);
    unmount();
    expect(client.disconnect).toHaveBeenCalledTimes(1);
  });

  it('leaves only the final Pusher client active after StrictMode effect replay', () => {
    const strictWrapper = ({ children }) => <StrictMode><AppProvider>{children}</AppProvider></StrictMode>;
    const { unmount } = renderHook(() => useRoomRealtime({ uid: 'member-1' }, 'community-appeal-hub'), { wrapper: strictWrapper });
    expect(mocks.clients.filter((client) => !client.disconnect.mock.calls.length)).toHaveLength(1);
    unmount();
    expect(mocks.clients.every((client) => client.disconnect.mock.calls.length === 1)).toBe(true);
  });
});
