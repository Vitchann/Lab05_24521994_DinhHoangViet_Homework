import { useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { auth, firebaseConfigured } from './lib/firebase.js';
import { apiRequest } from './lib/api.js';
import { ROOM_LIST } from './rooms.js';
import { useAppDispatch, useAppState, useActiveMessages } from './state/AppStateContext.jsx';
import SignIn from './components/SignIn.jsx';
import { useRoomRealtime } from './hooks/useRoomRealtime.js';

export function ChatWorkspace() {
  const state = useAppState();
  const dispatch = useAppDispatch();
  const user = state.user;
  const roomId = state.activeRoomId;
  const room = ROOM_LIST.find((item) => item.roomId === roomId);
  const messages = useActiveMessages();
  const historyStatus = state.historyByRoom[roomId] || 'idle';
  const historyPage = state.historyPageByRoom[roomId] || 1;
  const historyRetry = state.historyRetryByRoom[roomId] || 0;
  const hasMore = state.historyHasMoreByRoom[roomId] ?? true;
  const connectionState = useRoomRealtime(user, roomId);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState('');
  const [narrowViewport, setNarrowViewport] = useState(() => window.matchMedia('(max-width: 600px)').matches);
  const roomToggleRef = useRef(null);
  const roomNavigationRef = useRef(null);
  const previousDrawerOpen = useRef(false);

  useEffect(() => {
    const media = window.matchMedia('(max-width: 600px)');
    const update = () => setNarrowViewport(media.matches);
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    if (narrowViewport && state.drawerOpen) roomNavigationRef.current?.querySelector('button')?.focus();
    if (narrowViewport && previousDrawerOpen.current && !state.drawerOpen) roomToggleRef.current?.focus();
    previousDrawerOpen.current = state.drawerOpen;
  }, [narrowViewport, state.drawerOpen]);

  useEffect(() => {
    if (!state.drawerOpen || !narrowViewport) return undefined;
    function closeOnEscape(event) {
      if (event.key === 'Escape') dispatch({ type: 'drawer/closed' });
    }
    document.addEventListener('keydown', closeOnEscape);
    return () => document.removeEventListener('keydown', closeOnEscape);
  }, [dispatch, narrowViewport, state.drawerOpen]);

  useEffect(() => {
    if (!user) return undefined;
    const controller = new AbortController();
    dispatch({ type: 'history/started', roomId });
    apiRequest(`/api/rooms/${roomId}/messages?page=${historyPage}&limit=50`, user, { signal: controller.signal })
      .then((result) => dispatch({ type: 'history/succeeded', roomId, page: result.page, hasMore: result.page < result.totalPages, items: result.items }))
      .catch((error) => {
        if (error.name !== 'AbortError') dispatch({ type: 'history/failed', roomId, message: error.message });
      });
    return () => controller.abort();
  }, [dispatch, user?.uid, roomId, historyPage, historyRetry]);

  async function sendMessage(event) {
    event.preventDefault();
    if (!draft.trim() || sending) return;
    setSending(true);
    setSendError('');
    try {
      const result = await apiRequest(`/api/rooms/${roomId}/messages`, user, {
        method: 'POST', body: JSON.stringify({ text: draft }),
      });
      dispatch({ type: 'message/received', message: result.item });
      setDraft('');
    } catch (error) {
      setSendError(error.message);
    } finally {
      setSending(false);
    }
  }

  async function logout() {
    try {
      await signOut(auth);
      dispatch({ type: 'messages/cleared' });
    } catch (error) {
      dispatch({ type: 'auth/error', message: error.message || 'Sign-out failed.' });
    }
  }

  return <div className="app-frame">
    <header className="topbar">
      <a className="wordmark" href="#home" aria-label="Two Rooms home">two<span>rooms</span></a>
      <div className="account-area">
        <span className="avatar" aria-hidden="true">{user?.displayName?.slice(0, 1) || 'M'}</span>
        <span className="account-name">{user?.displayName || 'Member'}</span>
        <button className="quiet-button" onClick={logout}>Sign out</button>
      </div>
    </header>

    <div className="workspace-layout">
      <button ref={roomToggleRef} className="room-toggle" type="button" aria-expanded={state.drawerOpen} aria-controls="room-navigation"
        onClick={() => dispatch({ type: 'drawer/toggled' })}>
        <span aria-hidden="true">☰</span> Conversations <span aria-hidden="true">⌄</span>
      </button>
      <aside ref={roomNavigationRef} id="room-navigation" className={`room-sidebar${state.drawerOpen ? ' is-open' : ''}`} aria-label="Conversations"
        aria-hidden={narrowViewport && !state.drawerOpen} inert={narrowViewport && !state.drawerOpen}>
        <div className="sidebar-heading"><span>YOUR SPACES</span><span aria-hidden="true">•••</span></div>
        <nav className="room-list" aria-label="Chat rooms">
          {ROOM_LIST.map((item, index) => <button key={item.roomId} type="button" className={`room-link${item.roomId === roomId ? ' is-active' : ''}`}
            aria-current={item.roomId === roomId ? 'page' : undefined}
            onClick={() => dispatch({ type: 'room/selected', roomId: item.roomId })}>
            <span className={`room-avatar room-avatar-${index}`} aria-hidden="true">{index === 0 ? 'C' : 'H'}</span>
            <span className="room-copy"><strong>{item.name}</strong><small>{item.hashtag}</small></span>
            <span className="room-chevron" aria-hidden="true">›</span>
          </button>)}
        </nav>
        <div className="sidebar-note"><span className="lock-icon" aria-hidden="true">▣</span><p>Room messages are shared with signed-in members.</p></div>
      </aside>

      {state.drawerOpen && <button className="drawer-backdrop" aria-label="Close conversations" onClick={() => dispatch({ type: 'drawer/closed' })} />}

      <main className="chat-panel" aria-labelledby="room-title">
        <header className="room-header">
          <div><p className="eyebrow">CONVERSATION ROOM</p><h1 id="room-title">{room.name}</h1><p>{room.hashtag}</p></div>
          <div className="connection-status" role="status"><span className={`connection-dot state-${connectionState}`} aria-hidden="true" />{connectionState}</div>
        </header>
        <section className="message-scroll" role="region" aria-label={`${room.name} messages`}>
          {historyStatus === 'loading' && messages.length === 0 && <p className="center-note" role="status">Loading conversation…</p>}
          {historyStatus === 'error' && <p className="center-note error-note" role="alert">{state.error} <button className="text-button" onClick={() => dispatch({ type: 'history/retry', roomId })}>Try again</button></p>}
          {historyStatus === 'ready' && messages.length === 0 && <div className="welcome-note"><span className="welcome-mark">✳</span><h2>Start with a hello.</h2><p>This is a new space. Say something kind.</p></div>}
          {hasMore && messages.length > 0 && <button className="load-older" type="button" disabled={historyStatus === 'loading'} onClick={() => dispatch({ type: 'history/page-requested', roomId })}>Load older messages</button>}
          {messages.map((message) => <article key={message._id} className={`message${message.senderUid === user?.uid ? ' own-message' : ''}`}>
            <div className="message-avatar" aria-hidden="true">{message.senderName.slice(0, 1)}</div>
            <div className="message-content"><div className="message-meta"><strong>{message.senderName}</strong><time dateTime={message.createdAt}>{new Date(message.createdAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}</time></div>
              <p>{message.text}</p></div>
          </article>)}
        </section>
        <form className="composer" onSubmit={sendMessage}>
          <label className="sr-only" htmlFor="message-draft">Write a message in {room.name}</label>
          <textarea id="message-draft" rows="1" maxLength="2000" placeholder="Write a message…" value={draft} onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); event.currentTarget.form.requestSubmit(); } }} />
          <button className="send-button" type="submit" disabled={!draft.trim() || sending} aria-label="Send message">{sending ? '…' : '↑'}</button>
          <p className="composer-hint">Press Enter to send · Shift + Enter for a new line</p>
          {sendError && <p className="form-error" role="alert">{sendError}</p>}
        </form>
        <p className="sr-only" aria-live="polite">{state.announcement}</p>
      </main>
    </div>
  </div>;
}

export default function App() {
  const state = useAppState();
  const dispatch = useAppDispatch();
  const [authLoading, setAuthLoading] = useState(true);

  useEffect(() => {
    if (!firebaseConfigured || !auth) {
      setAuthLoading(false);
      return undefined;
    }
    return onAuthStateChanged(auth, (user) => {
      dispatch({ type: 'auth/changed', user });
      setAuthLoading(false);
    }, (error) => {
      dispatch({ type: 'auth/error', message: error.message || 'Authentication could not be checked.' });
      setAuthLoading(false);
    });
  }, [dispatch]);

  if (authLoading) return <main className="signin-page"><p role="status">Checking sign-in…</p></main>;
  if (!state.user) return <SignIn error={state.error} onError={(message) => dispatch({ type: 'auth/error', message })} />;
  return <ChatWorkspace />;
}
