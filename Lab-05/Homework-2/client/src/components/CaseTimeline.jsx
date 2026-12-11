import { useEffect, useState } from 'react';
import { fetchCase } from '../lib/api';

export function CaseTimeline() {
  const [caseFile, setCaseFile] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    fetchCase(controller.signal)
      .then(setCaseFile)
      .catch((err) => err.name !== 'AbortError' && setError(err.message));
    return () => controller.abort();
  }, []);

  if (error) return <aside className="case-panel"><p role="alert">{error}</p></aside>;
  if (!caseFile) return <aside className="case-panel"><p role="status">Loading case file…</p></aside>;

  return (
    <aside className="case-panel" aria-labelledby="case-title">
      <h2 id="case-title">{caseFile.title}</h2>
      <p className="case-source">{caseFile.caseId} · {caseFile.source}</p>
      <ol className="case-timeline">
        {caseFile.timeline.map((e, i) => (
          <li key={i}>
            <time dateTime={e.at}>{new Date(e.at).toLocaleDateString('en-GB', { timeZone: 'UTC' })}</time>
            <span>{e.label}</span>
          </li>
        ))}
      </ol>
      <h3>HUD thresholds</h3>
      <ul className="case-legend">
        <li><span className="hud-badge" data-state="NOMINAL">NOMINAL</span> ≥ {caseFile.thresholds.nominalFps} fps</li>
        <li><span className="hud-badge" data-state="MARGINAL">MARGINAL</span> {caseFile.thresholds.marginalFps}–{caseFile.thresholds.nominalFps} fps</li>
        <li><span className="hud-badge" data-state="DESYNC">DESYNC</span> &lt; {caseFile.thresholds.marginalFps} fps</li>
      </ul>
    </aside>
  );
}