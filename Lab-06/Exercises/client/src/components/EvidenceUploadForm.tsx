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
  // Wired to the signed direct-upload pipeline in EX1; the shell only validates and hands off.
  onSubmit: (input: EvidenceSubmission) => Promise<void>;
}

// Client-side guard (first tier of the two-tier check; the server re-validates).
export function checkFile(file: File | null): string | null {
  if (!file || file.size === 0) return 'Choose an image to upload';
  if (!(ALLOWED_TYPES as readonly string[]).includes(file.type)) return 'Only JPEG, PNG or WebP images';
  if (file.size > MAX_BYTES) return 'Image must be 5 MB or smaller';
  return null;
}

// Ex 0.2: native browser FormData (no Node 'form-data' package, no manual multipart
// boundary header), labelled inputs via useId, one form onSubmit handler.
export function EvidenceUploadForm({ signedIn, onSubmit }: EvidenceUploadFormProps) {
  const id = useId();
  const captionId = `${id}-caption`;
  const fileId = `${id}-file`;
  const hintId = `${id}-hint`;

  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const previewRef = useRef<string | null>(null);

  // Release the last object URL when the form unmounts (no blob memory leak).
  useEffect(() => () => {
    if (previewRef.current) URL.revokeObjectURL(previewRef.current);
  }, []);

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
    const fileProblem = checkFile(file instanceof File ? file : null);
    if (fileProblem) return setError(fileProblem);

    const parsed = NewPostSchema.safeParse({ caption: data.get('caption') });
    if (!parsed.success) return setError(parsed.error.issues[0]?.message ?? 'Invalid caption');

    setError(null);
    setBusy(true);
    setStatus('Uploading…');
    try {
      await onSubmit({ caption: parsed.data.caption, file: file as File });
      form.reset();
      replacePreview(null);
      setStatus('Evidence posted');
    } catch (err) {
      setStatus('');
      setError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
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