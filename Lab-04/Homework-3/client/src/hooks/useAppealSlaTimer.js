import { useState, useEffect, useCallback, useRef } from 'react';

/**
 * High-precision countdown hook with zero tab-drift using Page Visibility API.
 * Calculates remaining time against absolute server-adjusted timestamps.
 */
export function useAppealSlaTimer(slaDeadline, serverNow, onResync) {
  const deadlineMs = slaDeadline ? new Date(slaDeadline).getTime() : 0;
  const offsetRef = useRef(0);

  const [remainingMs, setRemainingMs] = useState(() => {
    if (!deadlineMs || Number.isNaN(deadlineMs) || !serverNow) return 0;
    return Math.max(0, deadlineMs - serverNow);
  });

  const computeRemaining = useCallback(() => {
    if (!deadlineMs || Number.isNaN(deadlineMs)) return 0;
    const adjustedNow = Date.now() + offsetRef.current;
    return Math.max(0, deadlineMs - adjustedNow);
  }, [deadlineMs]);

  useEffect(() => {
    if (serverNow) {
      offsetRef.current = serverNow - Date.now();
    }
  }, [serverNow]);

  const resyncTimerWithServer = useCallback(async () => {
    if (typeof onResync === 'function') {
      try {
        await onResync();
      } catch (err) {
        console.error('Failed to resync SLA timer with server:', err);
      }
    }
    setRemainingMs(computeRemaining());
  }, [onResync, computeRemaining]);

  useEffect(() => {
    if (!deadlineMs || Number.isNaN(deadlineMs)) return undefined;

    const immediateId = setTimeout(() => {
      setRemainingMs(computeRemaining());
    }, 0);

    const intervalId = setInterval(() => {
      setRemainingMs(computeRemaining());
    }, 1000);

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        resyncTimerWithServer();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      clearTimeout(immediateId);
      clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [deadlineMs, computeRemaining, resyncTimerWithServer]);

  const totalSeconds = Math.ceil(remainingMs / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  const formatted = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;

  return {
    remainingMs,
    totalSeconds,
    formatted,
    isExpired: deadlineMs > 0 && remainingMs <= 0,
    resyncTimerWithServer,
  };
}
