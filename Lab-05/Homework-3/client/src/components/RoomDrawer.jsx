import { Hash } from 'lucide-react';
import { useAppDispatch, useAppState } from '../context/appContext';

// Room list: a sidebar on wide containers, a toggleable drawer below 600px.
export function RoomDrawer() {
  const { rooms, activeRoom, drawerOpen } = useAppState();
  const dispatch = useAppDispatch();

  return (
    <nav
      id="room-drawer"
      className="chat-drawer"
      data-open={drawerOpen}
      aria-label="Chat rooms"
      onKeyDown={(e) => e.key === 'Escape' && dispatch({ type: 'CLOSE_DRAWER' })}
    >
      <h2 className="drawer-title">Rooms</h2>
      <ul className="room-list">
        {rooms.map((room) => (
          <li key={room.id}>
            <button
              type="button"
              className="touch-btn room-btn"
              aria-current={activeRoom === room.id ? 'true' : undefined}
              onClick={() => dispatch({ type: 'SET_ROOM', payload: room.id })}
            >
              <Hash size={16} aria-hidden="true" />
              <span>
                <span className="room-name">{room.name}</span>
                <span className="room-topic">{room.topic}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </nav>
  );
}