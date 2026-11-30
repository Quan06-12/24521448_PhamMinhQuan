import { useMemo, useCallback } from 'react';
import { useParams } from 'react-router';
import { useJson } from '../hooks/useJson';
import { useAppealSlaTimer } from '../hooks/useAppealSlaTimer';
import FairPlayAppealPortal from '../components/FairPlayAppealPortal';

/**
 * Computes the Disproportionality Derived Matrix directly during render.
 * Supports flexible dossier item shapes from server/data/dossiers.js.
 */
function computeMatrix(dossierData) {
  if (!dossierData) {
    return { rows: [], totalPenalty: 0, totalBaseline: 0, overallRatio: 0, verdict: 'N/A' };
  }

  const rawItems =
    dossierData.incidents ||
    dossierData.infractions ||
    dossierData.penalties ||
    dossierData.cases ||
    [];

  const rows = rawItems.map((item, idx) => {
    const applied = Number(item.appliedPenalty ?? item.penaltyPoints ?? item.penaltyWeight ?? item.penalty ?? 0);
    const baseline = Number(item.baselinePenalty ?? item.standardPoints ?? item.baselineWeight ?? item.baseline ?? 1);
    const safeBaseline = baseline > 0 ? baseline : 1;
    const ratio = Number((applied / safeBaseline).toFixed(2));

    return {
      id: item.id || item._id || `case-${idx + 1}`,
      title: item.title || item.rule || item.offense || item.description || `Incident #${idx + 1}`,
      applied,
      baseline: safeBaseline,
      ratio,
      disproportionate: ratio > 1.5,
    };
  });

  const totalPenalty = rows.reduce((sum, r) => sum + r.applied, 0);
  const totalBaseline = rows.reduce((sum, r) => sum + r.baseline, 0);
  const overallRatio = totalBaseline > 0 ? Number((totalPenalty / totalBaseline).toFixed(2)) : 0;

  let verdict = 'PROPORTIONATE';
  if (overallRatio > 2.0) verdict = 'SEVERE DISPROPORTIONALITY';
  else if (overallRatio > 1.25) verdict = 'DISPROPORTIONATE';

  return { rows, totalPenalty, totalBaseline, overallRatio, verdict };
}

function DossierView({ playerId, dossier, appeals, serverNow, onResync }) {
  // Disproportionality Derived Matrix computation during render
  const matrix = useMemo(() => computeMatrix(dossier), [dossier]);

  // Use the latest appeal's SLA deadline, or fallback to dossier-level deadline if present
  const activeDeadline = appeals?.[0]?.slaDeadline || dossier?.slaDeadline || null;
  const { formatted, isExpired } = useAppealSlaTimer(activeDeadline, serverNow, onResync);

  return (
    <article aria-labelledby="dossier-heading">
      <header>
        <h1 id="dossier-heading">
          Dossier: {dossier?.displayName || dossier?.name || playerId}
        </h1>
        <p>
          <strong>Team / Role:</strong> {dossier?.team || 'S3T'} |{' '}
          <strong>Overall Disproportionality Ratio:</strong> {matrix.overallRatio}x ({matrix.verdict})
        </p>
        {activeDeadline ? (
          <p role="timer" aria-live="polite">
            <strong>Appeal SLA Countdown:</strong>{' '}
            {isExpired ? 'Expired (00:00)' : formatted}
          </p>
        ) : (
          <p>
            <strong>Appeal SLA Countdown:</strong> No active appeal submitted yet.
          </p>
        )}
      </header>

      <section aria-labelledby="matrix-heading">
        <h2 id="matrix-heading">Disproportionality Derived Matrix</h2>
        {matrix.rows.length === 0 ? (
          <p>No penalty records found in this dossier.</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Incident / Rule</th>
                <th>Applied Penalty</th>
                <th>Baseline</th>
                <th>Ratio</th>
                <th>Flag</th>
              </tr>
            </thead>
            <tbody>
              {matrix.rows.map((row) => (
                <tr key={row.id}>
                  <td>{row.title}</td>
                  <td>{row.applied}</td>
                  <td>{row.baseline}</td>
                  <td>{row.ratio}x</td>
                  <td>{row.disproportionate ? 'Disproportionate' : 'Normal'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section aria-labelledby="appeals-heading">
        <h2 id="appeals-heading">Submitted Appeals ({appeals?.length || 0})</h2>
        {!appeals || appeals.length === 0 ? (
          <p>No appeals filed for this dossier yet.</p>
        ) : (
          <ul>
            {appeals.map((appeal) => (
              <li key={appeal._id || appeal.id}>
                <strong>{appeal.appellantName || playerId}</strong> â€” {appeal.reason}
                {appeal.slaDeadline && (
                  <span> (SLA Deadline: {new Date(appeal.slaDeadline).toLocaleString()})</span>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <FairPlayAppealPortal playerId={playerId} onAppealCreated={onResync} />
    </article>
  );
}

export default function DossierPage() {
  const { playerId } = useParams();
  const { data, loading, error, status, reload } = useJson(`/dossiers/${playerId}`);

  const handleResync = useCallback(() => {
    if (typeof reload === 'function') {
      return reload();
    }
    return undefined;
  }, [reload]);

  if (loading) {
    return <p role="status">Loading dossier...</p>;
  }

  if (status === 404) {
    return (
      <section role="alert">
        <h1>Dossier not found</h1>
        <p>No fair-play dossier exists for "{playerId}".</p>
      </section>
    );
  }

  if (error || !data?.dossier) {
    return (
      <section role="alert">
        <h1>Unable to load dossier</h1>
        <p>{error?.message || 'An unexpected error occurred.'}</p>
        <button type="button" onClick={handleResync}>
          Retry
        </button>
      </section>
    );
  }

  return (
    <DossierView
      playerId={playerId}
      dossier={data.dossier}
      appeals={data.appeals || []}
      serverNow={data.serverNow}
      onResync={handleResync}
    />
  );
}
