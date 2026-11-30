import { useEffect, useState } from 'react';
import { ReelCard } from './ReelCard';
import '../styles/Reels.css';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000';

export function ReelsFeed() {
  const [reels, setReels] = useState([]);
  const [status, setStatus] = useState('loading'); // 'loading' | 'ready' | 'error'
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();

    async function loadReels() {
      try {
        const res = await fetch(`${API_BASE}/api/v2/reels`, { signal: controller.signal });
        if (!res.ok) throw new Error(`GET /api/v2/reels failed (${res.status})`);
        const data = await res.json();
        setReels(Array.isArray(data) ? data : []);
        setStatus('ready');
      } catch (err) {
        if (err.name === 'AbortError') return; // unmounted or StrictMode re-run
        setError(err.message);
        setStatus('error');
      }
    }

    loadReels();
    return () => controller.abort();
  }, []);

  // Server is the source of truth: replace the reel with the atomically updated document.
  const handleEndorse = async (id) => {
    try {
      const res = await fetch(`${API_BASE}/api/v2/reels/${id}/endorse`, { method: 'PATCH' });
      if (!res.ok) throw new Error(`Endorse failed (${res.status})`);
      const updated = await res.json();
      setReels((prev) => prev.map((r) => (r._id === updated._id ? updated : r)));
      setError('');
    } catch (err) {
      setError(err.message);
    }
  };

  if (status === 'loading') {
    return <p className="status-msg" role="status">Loading reels…</p>;
  }

  return (
    <section className="reels-feed" aria-label="60fps Handcam Reels">
      {error && (
        <p className="status-msg" role="alert">
          {error}
        </p>
      )}
      {status === 'ready' && reels.length === 0 && (
        <p className="status-msg">No reels yet. Run <code>npm run seed</code> in server/.</p>
      )}
      {reels.map((reel) => (
        <ReelCard key={reel._id} reel={reel} onEndorse={handleEndorse} />
      ))}
    </section>
  );
}
