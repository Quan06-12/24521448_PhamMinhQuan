import { useEffect } from 'react';
import Pusher from 'pusher-js';
import { useAppDispatch } from '../context/appContext';

const KEY = import.meta.env.VITE_PUSHER_KEY;
const CLUSTER = import.meta.env.VITE_PUSHER_CLUSTER;

// One socket per room. Deps are [roomId, dispatch] only – never the messages array,
// otherwise every incoming message would tear down and reopen the WebSocket.
export function useRealtimeRoom(roomId) {
  const dispatch = useAppDispatch();

  useEffect(() => {
    if (!KEY || !CLUSTER || !roomId) return;

    const pusher = new Pusher(KEY, { cluster: CLUSTER });
    const channelName = `room-${roomId}`;
    const channel = pusher.subscribe(channelName);

    channel.bind('new-message', (data) => {
      dispatch({ type: 'APPEND_MESSAGE', payload: data });
    });

    // Mandatory teardown: unbind handlers, leave the channel, close the socket.
    return () => {
      channel.unbind_all();
      pusher.unsubscribe(channelName);
      pusher.disconnect();
    };
  }, [roomId, dispatch]);
}