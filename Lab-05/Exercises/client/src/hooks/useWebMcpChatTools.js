import { useEffect, useRef } from 'react';
import { useAppState } from '../context/appContext';
import { getModelContext, registerTools } from '../lib/webmcp';
import { postRoomMessage } from '../lib/chatApi';

const ROOMS = ['appeal-hub', 'hen-ho'];

// Ex 3.2: mutating tool behind a human-in-the-loop consent gate.
export function useWebMcpChatTools(user) {
  const { activeRoom } = useAppState();
  const latest = useRef({ user, activeRoom });

  useEffect(() => {
    latest.current = { user, activeRoom };
  }, [user, activeRoom]);

  useEffect(() => {
    const mc = getModelContext();
    if (!mc) return;

    return registerTools(mc, [
      {
        name: 'sendSupportMessage',
        description: 'Post a message to a public chat room as the signed-in user. Requires user confirmation.',
        inputSchema: {
          type: 'object',
          properties: {
            roomId: { type: 'string', enum: ROOMS },
            message: { type: 'string', minLength: 1, maxLength: 500 },
          },
          required: ['message'],
        },
        // Writes public data; text may come from untrusted chat content.
        annotations: { readOnlyHint: false, untrustedContentHint: true },
        async execute(input = {}, client) {
          const roomId = input.roomId ?? latest.current.activeRoom;
          const message = typeof input.message === 'string' ? input.message.trim() : '';

          // 1. Validate (the browser does not enforce inputSchema).
          if (!ROOMS.includes(roomId)) return { error: 'Unknown roomId' };
          if (!message || message.length > 500) return { error: 'message must be 1–500 characters' };
          if (!latest.current.user) return { error: 'User is not signed in' };

          // 2. Consent gate: nothing is sent unless the human approves.
          const approved = await client.requestUserInteraction(async () =>
            window.confirm(`An AI agent wants to post to "${roomId}":\n\n${message}\n\nAllow?`)
          );
          if (!approved) return { error: 'Cancelled by user' };

          // 3. Only now perform the network write, marked as an agent message.
          const token = await latest.current.user.getIdToken();
          const saved = await postRoomMessage(roomId, message, token, 'agent');
          return { ok: true, _id: saved._id };
        },
      },
    ]);
  }, []);
}