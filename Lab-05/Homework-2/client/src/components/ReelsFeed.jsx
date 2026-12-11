import { useEffect, useMemo, useState } from 'react';
import { useAppDispatch, useAppState } from '../context/appContext';
import { fetchReels, postSignature } from '../lib/api';
import { ReelCard } from './ReelCard';
import '../styles/Reels.css';

export function ReelsFeed({ user }) {
  const { reels, filters, endorsedIds } = useAppState();
  const dispatch = useAppDispatch();
  const [status, setStatus] = useState('loading'); // loading | ready | error
  const [notice, setNotice] = useState('');

  // Load once; abort on unmount (and on the StrictMode re-run).
  useEffect(() => {
    const controller = new AbortController();
    fetchReels(controller.signal)
      .then((list) => {
        dispatch({ type: 'SET_REELS', payload: list });
        setStatus('ready');
      })
      .catch((err) => {
        if (err.name === 'AbortError') return;
        setNotice(err.message);
        setStatus('error');
      });
    return () => controller.abort();
  }, [dispatch]);

  // Zero-effect derived filtering: computed during render, never copied into state.
  const visible = useMemo(
    () =>
      reels.filter(
        (r) => (!filters.player || r.playerTag === filters.player) && (!filters.stage || r.stage === filters.stage)
      ),
    [reels, filters.player, filters.stage]
  );

  const handleEndorse = async (reelId) => {
    if (!user) return;
    try {
      const { status: code, body } = await postSignature(reelId, await user.getIdToken());
      if (code === 201) {
        dispatch({ type: 'REEL_UPDATED', payload: body });
        dispatch({ type: 'MARK_ENDORSED', id: reelId });
        setNotice('Endorsement recorded.');
      } else if (code === 409) {
        dispatch({ type: 'MARK_ENDORSED', id: reelId });
        setNotice('You have already endorsed this reel (409 – counted once).');
      } else {
        setNotice(body.error || `Endorse failed (${code})`);
      }
    } catch (err) {
      setNotice(err.message);
    }
  };

  if (status === 'loading') return <p className="status-msg" role="status">Loading evidence reels…</p>;

  return (
    <section className="reels-column" aria-label="60fps handcam reels">
      <p className="visually-hidden" role="status" aria-live="polite">{notice}</p>
      {notice && <p className="status-msg" aria-hidden="true">{notice}</p>}
      <p className="result-count">{visible.length} of {reels.length} reels</p>
      <div className="reels-feed">
        {visible.length === 0 && status === 'ready' && <p className="status-msg">No reels match these filters.</p>}
        {visible.map((reel) => (
          <ReelCard
            key={reel._id}
            reel={reel}
            endorsed={endorsedIds.includes(reel._id)}
            canEndorse={Boolean(user)}
            onEndorse={handleEndorse}
          />
        ))}
      </div>
    </section>
  );
}