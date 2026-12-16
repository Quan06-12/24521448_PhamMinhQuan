import Pusher from 'pusher-js';

// One shared Pusher connection for every live hook (tracker + reactions): a second socket per
// hook would double the connection count under matchday traffic. Reference-counted, so the
// socket closes when the last subscriber unmounts. Disabled (null) when VITE_PUSHER_KEY is empty,
// e.g. in CI and Playwright runs.
let client: Pusher | null = null;
let users = 0;

export function subscribe(channelName: string, event: string, onEvent: (raw: unknown) => void): () => void {
  const key = import.meta.env.VITE_PUSHER_KEY;
  if (!key) return () => {};

  client ??= new Pusher(key, { cluster: import.meta.env.VITE_PUSHER_CLUSTER || 'ap1' });
  users++;
  const channel = client.subscribe(channelName);
  channel.bind(event, onEvent);

  return () => {
    channel.unbind(event, onEvent);
    users--;
    if (users === 0 && client) {
      client.disconnect();
      client = null;
    }
  };
}
