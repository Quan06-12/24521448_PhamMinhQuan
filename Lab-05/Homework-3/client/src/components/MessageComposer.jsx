import { useId, useState } from 'react';
import { Send } from 'lucide-react';
import { useAppDispatch } from '../context/appContext';
import { postRoomMessage } from '../lib/chatApi';

export function MessageComposer({ user, roomId, onError }) {
  const dispatch = useAppDispatch();
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const inputId = useId();

  const handleSubmit = async (e) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text || !user) return;
    setSending(true);
    try {
      const saved = await postRoomMessage(roomId, text, await user.getIdToken());
      dispatch({ type: 'APPEND_MESSAGE', payload: saved }); // the reducer drops the Pusher duplicate
      setDraft('');
      onError('');
    } catch (err) {
      onError(err.message);
    } finally {
      setSending(false);
    }
  };

  return (
    <form className="chat-form" onSubmit={handleSubmit}>
      <label htmlFor={inputId} className="visually-hidden">Message</label>
      <input
        id={inputId}
        value={draft}
        maxLength={500}
        autoComplete="off"
        placeholder={user ? 'Write a message…' : 'Sign in to send messages'}
        disabled={!user || sending}
        onChange={(e) => setDraft(e.target.value)}
      />
      <button type="submit" className="touch-btn chat-send-btn" disabled={!user || sending || !draft.trim()} aria-label="Send message">
        <Send size={18} aria-hidden="true" />
      </button>
    </form>
  );
}