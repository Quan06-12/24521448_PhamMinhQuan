import { useEffect, useState } from 'react';
import { Menu, X } from 'lucide-react';
import { useAppDispatch, useAppState } from '../context/appContext';
import { useAuth } from '../hooks/useAuth';
import { useRealtimeRoom } from '../hooks/useRealtimeRoom';
import { fetchRoomMessages, fetchRooms } from '../lib/chatApi';
import { AuthButton } from './AuthButton';
import { ThemeToggle } from './ThemeToggle';
import { RoomDrawer } from './RoomDrawer';
import { MessageList } from './MessageList';
import { MessageComposer } from './MessageComposer';
import '../styles/ChatWorkspace.css';

const realtimeReady = Boolean(import.meta.env.VITE_PUSHER_KEY);

export function ChatWorkspace() {
  const { rooms, activeRoom, messages, drawerOpen } = useAppState();
  const dispatch = useAppDispatch();
  const auth = useAuth();
  const [error, setError] = useState('');

  useRealtimeRoom(activeRoom); // exactly one Pusher socket, deps [roomId, dispatch]

  useEffect(() => {
    const controller = new AbortController();
    fetchRooms(controller.signal)
      .then((list) => dispatch({ type: 'SET_ROOMS', payload: list }))
      .catch((err) => err.name !== 'AbortError' && setError(err.message));
    return () => controller.abort();
  }, [dispatch]);

  // Load the history of the active room; abort if the user switches again quickly.
  useEffect(() => {
    const controller = new AbortController();
    fetchRoomMessages(activeRoom, controller.signal)
      .then((list) => {
        dispatch({ type: 'SET_MESSAGES', payload: list });
        setError('');
      })
      .catch((err) => err.name !== 'AbortError' && setError(err.message));
    return () => controller.abort();
  }, [activeRoom, dispatch]);

  const room = rooms.find((r) => r.id === activeRoom) ?? { name: activeRoom, topic: '' };

  return (
    <div className="chat-workspace-container">
      <header className="workspace-header">
        <button
          type="button"
          className="touch-btn drawer-toggle"
          aria-expanded={drawerOpen}
          aria-controls="room-drawer"
          aria-label={drawerOpen ? 'Close room list' : 'Open room list'}
          onClick={() => dispatch({ type: 'TOGGLE_DRAWER' })}
        >
          {drawerOpen ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
        </button>
        <h1>S3T Chat Workspace</h1>
        <div className="toolbar">
          <AuthButton {...auth} onError={setError} />
          <ThemeToggle />
        </div>
      </header>

      <div className="workspace-body">
        <RoomDrawer />

        <main className="chat-panel" aria-labelledby="room-title">
          <div className="room-heading">
            <h2 id="room-title">{room.name}</h2>
            <p className="room-topic">{room.topic}</p>
          </div>
          {!realtimeReady && <p className="status-msg">Pusher not configured: messages appear after reload only.</p>}
          {error && <p className="status-msg" role="alert">{error}</p>}
          <MessageList messages={messages} currentUid={auth.user?.uid} roomName={room.name} />
          <MessageComposer user={auth.user} roomId={activeRoom} onError={setError} />
        </main>
      </div>
    </div>
  );
}