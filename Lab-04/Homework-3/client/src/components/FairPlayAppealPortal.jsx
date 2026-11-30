import { createContext, useContext, useState } from 'react';
import { requestJson } from '../api';
import styles from './FairPlayAppealPortal.module.css';

const AppealFormContext = createContext(null);

export function AppealFormProvider({ playerId, onAppealCreated, children }) {
  const [appellantName, setAppellantName] = useState('');
  const [category, setCategory] = useState('disproportionality');
  const [reason, setReason] = useState('');
  const [evidenceUrl, setEvidenceUrl] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);
  const [submitSuccess, setSubmitSuccess] = useState(false);

  const trimmedName = appellantName.trim();
  const trimmedReason = reason.trim();
  const trimmedUrl = evidenceUrl.trim();
  const nameError = appellantName.length > 0 && trimmedName.length < 2 ? 'Appellant name must be at least 2 characters.' : null;
  const reasonError = reason.length > 0 && trimmedReason.length < 10 ? 'Appeal reason must be at least 10 characters.' : null;
  const urlError = trimmedUrl.length > 0 && !/^https?:\/\//i.test(trimmedUrl) ? 'Evidence URL must start with http:// or https://' : null;
  const isValid = trimmedName.length >= 2 && trimmedReason.length >= 10 && !urlError && !submitting;

  async function handleSubmit(event) {
    event.preventDefault();
    if (!isValid) return;
    setSubmitting(true);
    setSubmitError(null);
    setSubmitSuccess(false);
    try {
      const payload = { playerId, appellantName: trimmedName, category, reason: trimmedReason, ...(trimmedUrl ? { evidenceUrl: trimmedUrl } : {}) };
      const created = await requestJson('/appeals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      setAppellantName('');
      setReason('');
      setEvidenceUrl('');
      setSubmitSuccess(true);
      if (typeof onAppealCreated === 'function') await onAppealCreated(created);
    } catch (err) {
      setSubmitError(err?.message || 'Failed to submit appeal.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AppealFormContext.Provider value={{ appellantName, setAppellantName, category, setCategory, reason, setReason, evidenceUrl, setEvidenceUrl, nameError, reasonError, urlError, isValid, submitting, submitError, submitSuccess, handleSubmit }}>
      {children}
    </AppealFormContext.Provider>
  );
}

function AppealFormFields() {
  const { appellantName, setAppellantName, category, setCategory, reason, setReason, evidenceUrl, setEvidenceUrl, nameError, reasonError, urlError, isValid, submitting, submitError, submitSuccess, handleSubmit } = useContext(AppealFormContext);
  return (
    <form onSubmit={handleSubmit} noValidate aria-label="Fair-Play Appeal Submission Form">
      {submitSuccess && <p className={styles.successText} role="status">Appeal submitted and SLA timer synced with server.</p>}
      <div className={styles.field}>
        <label htmlFor="appeal-appellant" className={styles.label}>Appellant / Team Representative</label>
        <input id="appeal-appellant" type="text" className={styles.input} value={appellantName} onChange={(e) => setAppellantName(e.target.value)} placeholder="e.g. Himass or TanVuu" aria-invalid={Boolean(nameError)} required />
        {nameError && <p className={styles.errorText} role="alert">{nameError}</p>}
      </div>
      <div className={styles.field}>
        <label htmlFor="appeal-category" className={styles.label}>Appeal Category</label>
        <select id="appeal-category" className={styles.input} value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="disproportionality">Disproportionality</option>
          <option value="evidence_review">Evidence Review</option>
          <option value="procedural">Procedural Error</option>
        </select>
      </div>
      <div className={styles.field}>
        <label htmlFor="appeal-reason" className={styles.label}>Appeal Reason</label>
        <textarea id="appeal-reason" className={styles.textarea} rows={4} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Describe the grounds for appeal (minimum 10 characters)..." aria-invalid={Boolean(reasonError)} required />
        {reasonError && <p className={styles.errorText} role="alert">{reasonError}</p>}
      </div>
      <div className={styles.field}>
        <label htmlFor="appeal-evidence" className={styles.label}>Evidence URL (optional)</label>
        <input id="appeal-evidence" type="url" className={styles.input} value={evidenceUrl} onChange={(e) => setEvidenceUrl(e.target.value)} placeholder="https://..." aria-invalid={Boolean(urlError)} />
        {urlError && <p className={styles.errorText} role="alert">{urlError}</p>}
      </div>
      {submitError && <p className={styles.errorText} role="alert">{submitError}</p>}
      <button type="submit" className={styles.button} disabled={!isValid}>{submitting ? 'Submitting...' : 'Submit Appeal'}</button>
    </form>
  );
}

export default function FairPlayAppealPortal({ playerId, onAppealCreated }) {
  return (
    <AppealFormProvider playerId={playerId} onAppealCreated={onAppealCreated}>
      <section className={styles.portal} aria-labelledby="appeal-portal-title">
        <h2 id="appeal-portal-title" className={styles.heading}>Fair-Play Appeal Portal</h2>
        <AppealFormFields />
      </section>
    </AppealFormProvider>
  );
}
