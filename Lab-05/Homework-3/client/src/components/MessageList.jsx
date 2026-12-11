import { useEffect, useRef } from 'react';

export function MessageList({ messages, currentUid, roomName }) {
  const endRef = useRef(null);

  // Keep the newest message visible (DOM sync only).
  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'end' });
  }, [messages.length]);

  return (
    <ol className="chat-list" aria-live="polite" aria-relevant="additions" aria-label={`Messages in ${roomName}`}>
      {messages.length === 0 && <li className="chat-empty">No messages yet.</li>}
      {messages.map((m) => (
        <li key={m._id} className={`chat-bubble${m.senderUid === currentUid ? ' is-mine' : ''}`}>
          <span className="chat-meta">
            {m.senderName} · <time dateTime={m.createdAt}>{new Date(m.createdAt).toLocaleTimeString()}</time>
          </span>
          <p>{m.text}</p>
        </li>
      ))}
      <li ref={endRef} aria-hidden="true" className="chat-end" />
    </ol>
  );
}