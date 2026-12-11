import { useEffect } from 'react';
import { Bot, ShieldCheck } from 'lucide-react';
import { useAppDispatch, useAppState } from '../context/appContext';
import { fetchMyAppeals } from '../lib/api';
import { TOOL_META } from '../agent/webmcpRegistry';
import { getModelContext } from '../lib/webmcp';

const runtime = getModelContext() ? (import.meta.env.DEV && window.__webmcp ? 'dev shim (__webmcp)' : 'native modelContext') : 'not available';

// Human side of the dual interface: what the agent can do, what it did, and what it staged.
export function AgentPanel({ user }) {
  const { agentLog, appeals } = useAppState();
  const dispatch = useAppDispatch();

  useEffect(() => {
    if (!user) return;
    const controller = new AbortController();
    user
      .getIdToken()
      .then((token) => fetchMyAppeals(token, controller.signal))
      .then((list) => dispatch({ type: 'SET_APPEALS', payload: list }))
      .catch((err) => err.name !== 'AbortError' && dispatch({ type: 'SET_APPEALS', payload: [] }));
    return () => controller.abort();
  }, [user, dispatch]);

  return (
    <section className="case-panel agent-panel" aria-labelledby="agent-title">
      <h2 id="agent-title"><Bot size={18} aria-hidden="true" /> Agent console</h2>
      <p className="case-source">WebMCP runtime: {runtime}</p>

      <ul className="tool-list">
        {TOOL_META.map((t) => (
          <li key={t.name}>
            <code>{t.name}</code>{' '}
            <span className="hud-badge" data-state={t.readOnly ? 'NOMINAL' : 'MARGINAL'}>
              {t.readOnly ? 'read-only' : 'needs consent'}
            </span>
          </li>
        ))}
      </ul>

      <h3>Activity</h3>
      {agentLog.length === 0 ? (
        <p className="case-source">No agent calls yet.</p>
      ) : (
        <ol className="agent-log" aria-live="polite">
          {agentLog.map((e) => (
            <li key={e.id} data-outcome={e.outcome}>
              <time dateTime={e.at}>{new Date(e.at).toLocaleTimeString()}</time> <code>{e.tool}</code> – {e.outcome}
              {e.detail ? `: ${e.detail}` : ''}
            </li>
          ))}
        </ol>
      )}

      <h3><ShieldCheck size={16} aria-hidden="true" /> My appeal drafts</h3>
      {!user && <p className="case-source">Sign in to see drafts.</p>}
      {user && appeals.length === 0 && <p className="case-source">No drafts yet.</p>}
      <ul className="appeal-list">
        {appeals.map((a) => (
          <li key={a._id}>
            <strong>{a.createdBy === 'agent' ? 'Agent draft' : 'Draft'}</strong> · {a.evidence?.fpsStability} ·{' '}
            {a.evidence?.minutesBeforeBan} min before ban
            <p>{a.summary}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}