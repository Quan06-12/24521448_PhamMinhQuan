import { useEffect, useId, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { NewPostSchema } from '../types/post';

export const MAX_BYTES = 5 * 1024 * 1024;
export const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;

export interface EvidenceSubmission {
  caption: string;
  file: File;
}

interface EvidenceUploadFormProps {
  signedIn: boolean;
  // Runs the signed direct-upload pipeline; reports 0-100 progress and honours the abort signal.
  onSubmit: (input: EvidenceSubmission, onProgress: (percent: number) => void, signal: AbortSignal) => Promise<void>;
}

// Client-side guard (first tier of the two-tier check; the server re-validates).
export function checkFile(file: File | null): string | null {
  if (!file || file.size === 0) return 'Choose an image to upload';
  if (!(ALLOWED_TYPES as readonly string[]).includes(file.type)) return 'Only JPEG, PNG or WebP images';
  if (file.size > MAX_BYTES) return 'Image must be 5 MB or smaller';
  return null;
}

// Ex 0.2 + Sprint 2: native browser FormData, labelled inputs via useId, one form onSubmit,
// live upload progress (<progress> + aria-live) and a cancel button wired to AbortController.
export function EvidenceUploadForm({ signedIn, onSubmit }: EvidenceUploadFormProps) {
  const id = useId();
  const captionId = `${id}-caption`;
  const fileId = `${id}-file`;
  const hintId = `${id}-hint`;
  const progressId = `${id}-progress`;

  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const previewRef = useRef<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  // On unmount: release the last object URL and cancel any upload still running.
  useEffect(
    () => () => {
      if (previewRef.current) URL.revokeObjectURL(previewRef.current);
      abortRef.current?.abort();
    },
    [],
  );

  function replacePreview(next: string | null) {
    if (previewRef.current) URL.revokeObjectURL(previewRef.current);
    previewRef.current = next;
    setPreviewUrl(next);
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] ?? null;
    const problem = checkFile(file);
    setError(problem);
    replacePreview(file && !problem ? URL.createObjectURL(file) : null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);

    const file = data.get('media');
    if (!(file instanceof File)) return setError('Choose an image to upload');
    const fileProblem = checkFile(file);
    if (fileProblem) return setError(fileProblem);

    const parsed = NewPostSchema.safeParse({ caption: data.get('caption') });
    if (!parsed.success) return setError(parsed.error.issues[0]?.message ?? 'Invalid caption');

    const controller = new AbortController();
    abortRef.current = controller;
    setError(null);
    setBusy(true);
    setProgress(0);
    setStatus('Requesting upload signature…');
    try {
      await onSubmit(
        { caption: parsed.data.caption, file },
        (percent) => {
          setProgress(percent);
          setStatus(percent < 100 ? `Uploading ${percent}%` : 'Saving post…');
        },
        controller.signal,
      );
      form.reset();
      replacePreview(null);
      setStatus('Evidence posted');
    } catch (err) {
      setStatus('');
      if (err instanceof DOMException && err.name === 'AbortError') setError('Upload cancelled');
      else setError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      abortRef.current = null;
      setBusy(false);
    }
  }

  return (
    <section className="upload" aria-labelledby={`${id}-title`}>
      <h2 id={`${id}-title`} className="section-title">
        Submit evidence
      </h2>

      {!signedIn && <p className="feed-note">Sign in to submit evidence.</p>}

      <form className="upload-form" onSubmit={handleSubmit} noValidate>
        <fieldset disabled={!signedIn || busy}>
          <div className="field">
            <label htmlFor={captionId}>Caption</label>
            <textarea id={captionId} name="caption" rows={3} maxLength={500} />
          </div>

          <div className="field">
            <label htmlFor={fileId}>Image</label>
            <input
              id={fileId}
              name="media"
              type="file"
              accept={ALLOWED_TYPES.join(',')}
              aria-describedby={hintId}
              onChange={handleFileChange}
            />
            <p id={hintId} className="field-hint">
              JPEG, PNG or WebP, up to 5 MB.
            </p>
          </div>

          {previewUrl && <img className="upload-preview" src={previewUrl} alt="Selected image preview" />}

          <button type="submit">{busy ? 'Uploading…' : 'Post evidence'}</button>
        </fieldset>
      </form>

      {busy && (
        <div className="upload-progress">
          <label htmlFor={progressId}>Upload progress</label>
          <progress id={progressId} max={100} value={progress}>
            {progress}%
          </progress>
          <button type="button" className="ghost-button" onClick={() => abortRef.current?.abort()}>
            Cancel upload
          </button>
        </div>
      )}

      {error && (
        <p role="alert" className="form-error">
          {error}
        </p>
      )}
      <p className="field-hint" aria-live="polite">
        {status}
      </p>
    </section>
  );
}