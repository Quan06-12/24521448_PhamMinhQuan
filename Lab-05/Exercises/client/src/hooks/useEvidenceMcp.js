import { useEffect, useRef } from 'react';
import { useAppState } from '../context/appContext';
import { getModelContext, registerTools } from '../lib/webmcp';

const PLAYERS = ['Himass', 'TanVuu'];

// Ex 3.1: read-only tool. Registered once; reads the latest list through a ref,
// so new evidence data does not unregister/re-register the tool.
export function useEvidenceMcp() {
  const { evidenceList } = useAppState();
  const listRef = useRef(evidenceList);

  useEffect(() => {
    listRef.current = evidenceList;
  }, [evidenceList]);

  useEffect(() => {
    const mc = getModelContext();
    if (!mc) return; // no WebMCP: the page works normally for humans

    return registerTools(mc, [
      {
        name: 'searchEvidenceClips',
        description: 'Search handcam evidence clips by player tag. Returns id, title, fps and vertical recoil.',
        inputSchema: {
          type: 'object',
          properties: { player: { type: 'string', enum: PLAYERS, description: 'Player tag' } },
        },
        annotations: { readOnlyHint: true },
        async execute({ player } = {}) {
          // The browser does not validate inputSchema, so validate here.
          if (player !== undefined && !PLAYERS.includes(player)) {
            return { error: `player must be one of ${PLAYERS.join(', ')}` };
          }
          const clips = listRef.current
            .filter((c) => !player || c.tag === player)
            .map(({ _id, title, tag, fps, verticalRecoilDeg }) => ({ _id, title, tag, fps, verticalRecoilDeg }));
          return { count: clips.length, clips };
        },
      },
    ]);
  }, []);
}