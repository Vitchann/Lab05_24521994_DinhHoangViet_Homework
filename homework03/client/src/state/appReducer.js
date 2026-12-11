export const initialState = {
  user: null,
  activeRoomId: 'community-appeal-hub',
  messagesByRoom: {},
  historyByRoom: {},
  historyPageByRoom: {},
  historyHasMoreByRoom: {},
  historyRetryByRoom: {},
  error: null,
  drawerOpen: false,
  announcement: '',
};

export function appReducer(state, action) {
  switch (action.type) {
    case 'auth/changed': return action.user
      ? { ...state, user: action.user, error: null }
      : { ...state, user: null, messagesByRoom: {}, historyByRoom: {}, historyPageByRoom: {}, historyHasMoreByRoom: {}, drawerOpen: false, error: null };
    case 'auth/error': return { ...state, error: action.message };
    case 'room/selected': return { ...state, activeRoomId: action.roomId, drawerOpen: false, error: null };
    case 'drawer/toggled': return { ...state, drawerOpen: !state.drawerOpen };
    case 'drawer/closed': return { ...state, drawerOpen: false };
    case 'history/started': return { ...state, historyByRoom: { ...state.historyByRoom, [action.roomId]: 'loading' } };
    case 'history/succeeded': {
      const messages = new Map((state.messagesByRoom[action.roomId] || []).map((message) => [message._id, message]));
      for (const message of action.items) if (message.roomId === action.roomId) messages.set(message._id, message);
      return {
        ...state,
        messagesByRoom: { ...state.messagesByRoom, [action.roomId]: [...messages.values()].sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt)) },
        historyByRoom: { ...state.historyByRoom, [action.roomId]: 'ready' },
        historyPageByRoom: { ...state.historyPageByRoom, [action.roomId]: action.page },
        historyHasMoreByRoom: { ...state.historyHasMoreByRoom, [action.roomId]: action.hasMore },
      };
    }
    case 'history/failed': return { ...state, historyByRoom: { ...state.historyByRoom, [action.roomId]: 'error' }, error: action.message };
    case 'message/received': {
      const message = action.message;
      if (!message?._id || !message.roomId) return state;
      const current = state.messagesByRoom[message.roomId] || [];
      if (current.some((item) => item._id === message._id)) return state;
      return {
        ...state,
        messagesByRoom: { ...state.messagesByRoom, [message.roomId]: [...current, message].sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt)) },
        announcement: `${message.senderName} sent a new message.`,
      };
    }
    case 'messages/cleared': return { ...state, user: null, messagesByRoom: {}, historyByRoom: {}, historyPageByRoom: {}, historyHasMoreByRoom: {}, drawerOpen: false, announcement: '' };
    case 'history/page-requested': return { ...state, historyPageByRoom: { ...state.historyPageByRoom, [action.roomId]: (state.historyPageByRoom[action.roomId] || 1) + 1 } };
    case 'history/retry': return { ...state, historyRetryByRoom: { ...state.historyRetryByRoom, [action.roomId]: (state.historyRetryByRoom[action.roomId] || 0) + 1 } };
    default: return state;
  }
}
