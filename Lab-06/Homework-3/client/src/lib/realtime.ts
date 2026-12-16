import Pusher from 'pusher-js';

// One shared Pusher connection for every live hook (tracker + reactions): a second socket per
// hook would double the connection count under matchday traffic. Reference-counted, so the
// socket closes when the last subscriber unmounts. Disabled when VITE_PUSHER_KEY is empty
// (CI and Playwright runs).
//
// The close is deferred: React StrictMode (dev) mounts, unmounts and remounts every effect at
// once, and closing the socket in that gap aborted it mid-handshake ("WebSocket is closed before
// the connection is established"). A remount inside the grace period keeps the same socket.
const CLOSE_GRACE_MS = 1000;

let client: Pusher | null = null;
let users = 0;
let closeTimer: ReturnType<typeof setTimeout> | undefined;

export function subscribe(channelName: string, event: string, onEvent: (raw: unknown) => void): () => void {
  const key = import.meta.env.VITE_PUSHER_KEY;
  if (!key) return () => {};

  clearTimeout(closeTimer);
  client ??= new Pusher(key, { cluster: import.meta.env.VITE_PUSHER_CLUSTER || 'ap1' });
  users++;
  const channel = client.subscribe(channelName);
  channel.bind(event, onEvent);

  return () => {
    channel.unbind(event, onEvent);
    users--;
    if (users > 0) return;
    closeTimer = setTimeout(() => {
      if (users === 0 && client) {
        client.disconnect();
        client = null;
      }
    }, CLOSE_GRACE_MS);
  };
}
