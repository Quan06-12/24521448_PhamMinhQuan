import { useEffect, useId, useRef, useState } from 'react';
import { LogIn, LogOut, Send } from 'lucide-react';
import { useAppDispatch, useAppState } from '../context/appContext';
import { useAuth } from '../hooks/useAuth';
import { useRealtimeRoom } from '../hooks/useRealtimeRoom';
import { useWebMcpChatTools } from '../hooks/useWebMcpChatTools';
import { fetchRoomMessages, postRoomMessage } from '../lib/chatApi';
import { firebaseReady } from '../lib/firebase';
import '../styles/Chat.css';

const ROOMS = [
  { id: 'appeal-hub', label: 'Community Appeal Hub' },
  { id: 'hen-ho', label: 'Hẹn Hò Nhưng Không Yêu' },
];
const realtimeReady = Boolean(import.meta.env.VITE_PUSHER_KEY);

export function ChatRoom() {
  const { activeRoom, messages } = useAppState();
  const dispatch = useAppDispatch();
  const { user, ready, signIn, logOut } = useAuth();
  const [draft, setDraft] = useState('');
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);
  const listEndRef = useRef(null);
  const inputId = useId();

  useRealtimeRoom(activeRoom);
  useWebMcpChatTools(user);

  // Load history when the room changes; abort if the user switches again quickly.
  useEffect(() => {
    const controller = new AbortController();
        fetchRoomMessages(activeRoom, controller.signal)
      .then((list) => {
        dispatch({ type: 'SET_MESSAGES', payload: list });
        setError(''); // a later success must clear a stale error banner
      })
      .catch((err) => {
        if (err.name !== 'AbortError') setError(err.message);
      });
    return () => controller.abort();
  }, [activeRoom, dispatch]);

  // Keep the newest message visible (DOM sync only).
  useEffect(() => {
    listEndRef.current?.scrollIntoView({ block: 'end' });
  }, [messages.length]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text || !user) return;
    setSending(true);
    try {
      const saved = await postRoomMessage(activeRoom, text, await user.getIdToken());
      dispatch({ type: 'APPEND_MESSAGE', payload: saved }); // reducer drops the Pusher duplicate
      setDraft('');
      setError('');
    } catch (err) {
      setError(err.message);
    } finally {
      setSending(false);
    }
  };

  return (
    <section className="chat-workspace" aria-label="Real-time chat">
      <header className="chat-header">
        <nav className="toolbar" aria-label="Rooms">
          {ROOMS.map((room) => (
            <button
              key={room.id}
              type="button"
              className="touch-btn"
              aria-pressed={activeRoom === room.id}
              onClick={() => dispatch({ type: 'SET_ROOM', payload: room.id })}
            >
              {room.label}
            </button>
          ))}
        </nav>

        {firebaseReady && ready && (
          user ? (
            <button type="button" className="touch-btn" onClick={logOut}>
              <LogOut size={18} aria-hidden="true" /> Sign out ({user.displayName})
            </button>
          ) : (
            <button type="button" className="touch-btn" onClick={() => signIn().catch((err) => setError(err.message))}>
              <LogIn size={18} aria-hidden="true" /> Sign in with Google
            </button>
          )
        )}
      </header>

      {!firebaseReady && <p className="status-msg">Firebase not configured: add VITE_FIREBASE_* to client/.env.local.</p>}
      {!realtimeReady && <p className="status-msg">Pusher not configured: add VITE_PUSHER_KEY / VITE_PUSHER_CLUSTER.</p>}
      {error && <p className="status-msg" role="alert">{error}</p>}

      {/* aria-live announces new messages to screen readers without stealing focus */}
      <ol className="chat-list" aria-live="polite" aria-relevant="additions">
        {messages.map((m) => (
          <li key={m._id} className={`chat-bubble${m.senderUid === user?.uid ? ' is-mine' : ''}`}>
            <span className="chat-meta">
              {m.senderName}
              {m.role === 'agent' && <span className="evidence-tag">AI agent</span>} ·{' '}
              <time dateTime={m.createdAt}>{new Date(m.createdAt).toLocaleTimeString()}</time>
            </span>
            <p>{m.text}</p>
          </li>
        ))}
        <li ref={listEndRef} aria-hidden="true" className="chat-end" />
      </ol>

      <form className="chat-form" onSubmit={handleSubmit}>
        <label htmlFor={inputId} className="visually-hidden">Message</label>
        <input
          id={inputId}
          value={draft}
          maxLength={500}
          placeholder={user ? 'Write a message…' : 'Sign in to send messages'}
          disabled={!user || sending}
          onChange={(e) => setDraft(e.target.value)}
        />
        <button type="submit" className="touch-btn" disabled={!user || sending || !draft.trim()} aria-label="Send message">
          <Send size={18} aria-hidden="true" />
        </button>
      </form>
    </section>
  );
}