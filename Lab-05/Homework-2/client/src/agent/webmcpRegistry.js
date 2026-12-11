import { useEffect, useRef } from 'react';
import { useAppDispatch } from '../context/appContext';
import { getModelContext, registerTools } from '../lib/webmcp';
import { fetchBanTimeline, fetchTelemetry, postAppeal } from '../lib/api';
import { draftAppealInput, reelIdInput, toInputSchema } from './schemas';
import { checkInjection, sanitizeText } from './injectionGuard';

export const TOOL_META = [
  { name: 'queryEvidenceTelemetry', readOnly: true },
  { name: 'compareBanTimeline', readOnly: true },
  { name: 'draftCommunityAppeal', readOnly: false },
];

const issues = (result) => result.error.issues.map((i) => `${i.path.join('.') || 'input'}: ${i.message}`).join('; ');

// Registers the three Homework 2 tools once; reads the signed-in user through a ref.
export function useWebMcpRegistry(user) {
  const dispatch = useAppDispatch();
  const userRef = useRef(user);

  useEffect(() => {
    userRef.current = user;
  }, [user]);

  useEffect(() => {
    const mc = getModelContext();
    if (!mc) return; // no WebMCP runtime: the human UI keeps working

    // Every agent call is shown to the human in the Agent activity panel.
    const log = (tool, outcome, detail) =>
      dispatch({
        type: 'AGENT_LOG',
        payload: { id: crypto.randomUUID(), at: new Date().toISOString(), tool, outcome, detail },
      });

    async function readTool(name, input, fetcher) {
      const parsed = reelIdInput.safeParse(input ?? {});
      if (!parsed.success) {
        log(name, 'rejected', issues(parsed));
        return { error: issues(parsed) };
      }
      try {
        const data = await fetcher(parsed.data.reelId);
        log(name, 'ok', parsed.data.reelId);
        return data;
      } catch (err) {
        log(name, 'error', err.message);
        return { error: err.message };
      }
    }

    return registerTools(mc, [
      {
        name: 'queryEvidenceTelemetry',
        description: 'Returns fps stability, vertical weapon recoil, audio/video desync and frame delta for one evidence reel.',
        inputSchema: toInputSchema(reelIdInput),
        annotations: { readOnlyHint: true },
        execute: (input) => readTool('queryEvidenceTelemetry', input, fetchTelemetry),
      },
      {
        name: 'compareBanTimeline',
        description: 'Compares the server ban-log timestamp with the 60fps handcam recording time for one reel.',
        inputSchema: toInputSchema(reelIdInput),
        annotations: { readOnlyHint: true },
        execute: (input) => readTool('compareBanTimeline', input, fetchBanTimeline),
      },
      {
        name: 'draftCommunityAppeal',
        description:
          'Stages a DRAFT community appeal for one reel as the signed-in user. Evidence is attached by the server. Always asks the user to confirm.',
        inputSchema: toInputSchema(draftAppealInput),
        annotations: { readOnlyHint: false },
        async execute(input, client) {
          const name = 'draftCommunityAppeal';

          // 1. Strict schema validation (unknown fields such as "verifiedData" or "status" are rejected).
          const parsed = draftAppealInput.safeParse(input ?? {});
          if (!parsed.success) {
            log(name, 'rejected', issues(parsed));
            return { error: issues(parsed) };
          }

          // 2. Injection boundary: the summary may echo untrusted chat or page text.
          const summary = sanitizeText(parsed.data.summary);
          const guard = checkInjection(summary);
          if (!guard.ok) {
            log(name, 'blocked', guard.reason);
            return { error: `Rejected: ${guard.reason}` };
          }
          if (!userRef.current) {
            log(name, 'rejected', 'user not signed in');
            return { error: 'User is not signed in' };
          }

          // 3. Human-in-the-loop consent gate: show exactly what will be staged.
          const approved = await client.requestUserInteraction(async () =>
            window.confirm(`An AI agent wants to stage a DRAFT appeal for reel ${parsed.data.reelId}:\n\n"${summary}"\n\nAllow?`)
          );
          if (!approved) {
            log(name, 'cancelled', 'user declined');
            return { error: 'Cancelled by user' };
          }

          // 4. Only now write; the server re-validates and attaches evidence from the database.
          try {
            const appeal = await postAppeal({ reelId: parsed.data.reelId, summary, createdBy: 'agent' }, await userRef.current.getIdToken());
            dispatch({ type: 'APPEAL_ADDED', payload: appeal });
            log(name, 'ok', `draft ${appeal._id}`);
            return { ok: true, appealId: appeal._id, status: appeal.status };
          } catch (err) {
            log(name, 'error', err.message);
            return { error: err.message };
          }
        },
      },
    ]);
  }, [dispatch]);
}