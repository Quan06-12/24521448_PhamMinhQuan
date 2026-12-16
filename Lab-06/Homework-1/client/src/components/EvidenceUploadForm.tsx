import { useEffect, useId, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { ALLOWED_TYPES, checkFile } from '../lib/uploadGuard';
import { NewPostSchema } from '../types/post';
import { NewStorySchema } from '../types/story';
import '../styles/upload.css';

export type UploadTarget = 'post' | 'story';

export interface EvidenceSubmission {
  target: UploadTarget;
  text: string; // caption for a post, label for a story
  file: File;
}

interface EvidenceUploadFormProps {
  signedIn: boolean;
  // Runs the signed direct-upload pipeline; reports 0-100 progress and honours the abort signal.
  onSubmit: (input: EvidenceSubmission, onProgress: (percent: number) => void, signal: AbortSignal) => Promise<void>;
}

const COPY: Record<UploadTarget, { text: string; max: number; submit: string; done: string }> = {
  post: { text: 'Caption', max: 500, submit: 'Post evidence', done: 'Evidence posted' },
  story: { text: 'Story label', max: 80, submit: 'Publish story', done: 'Story published (visible for 24 hours)' },
};

// Native browser FormData, labelled inputs via useId, one form onSubmit, live upload progress
// (<progress> + aria-live), cancel via AbortController. HW1: the same pipeline publishes either
// a feed post or a 24-hour incident story (radio group in a <fieldset> with a <legend>).
export function EvidenceUploadForm({ signedIn, onSubmit }: EvidenceUploadFormProps) {
  const id = useId();
  const textId = `${id}-text`;
  const fileId = `${id}-file`;
  const hintId = `${id}-hint`;
  const progressId = `${id}-progress`;

  const [target, setTarget] = useState<UploadTarget>('post');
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

  // Zod check of the text field for the selected target (server limits: 500 / 80).
  function parseText(raw: FormDataEntryValue | null): { ok: true; text: string } | { ok: false; message: string } {
    if (target === 'post') {
      const parsed = NewPostSchema.safeParse({ caption: raw });
      return parsed.success
        ? { ok: true, text: parsed.data.caption }
        : { ok: false, message: parsed.error.issues[0]?.message ?? 'Invalid caption' };
    }
    const parsed = NewStorySchema.safeParse({ label: raw });
    return parsed.success
      ? { ok: true, text: parsed.data.label }
      : { ok: false, message: parsed.error.issues[0]?.message ?? 'Invalid label' };
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget; // captured before any await
    const data = new FormData(form);

    const file = data.get('media');
    if (!(file instanceof File)) return setError('Choose an image to upload');
    const fileProblem = checkFile(file);
    if (fileProblem) return setError(fileProblem);

    const text = parseText(data.get('text'));
    if (!text.ok) return setError(text.message);

    const controller = new AbortController();
    abortRef.current = controller;
    setError(null);
    setBusy(true);
    setProgress(0);
    setStatus('Requesting upload signature…');
    try {
      await onSubmit(
        { target, text: text.text, file },
        (percent) => {
          setProgress(percent);
          setStatus(percent < 100 ? `Uploading ${percent}%` : 'Saving…');
        },
        controller.signal,
      );
      form.reset();
      replacePreview(null);
      setStatus(COPY[target].done);
    } catch (err) {
      setStatus('');
      if (err instanceof DOMException && err.name === 'AbortError') setError('Upload cancelled');
      else setError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      abortRef.current = null;
      setBusy(false);
    }
  }

  const copy = COPY[target];

  return (
    <section className="upload" aria-labelledby={`${id}-title`}>
      <h2 id={`${id}-title`} className="section-title">
        Submit evidence
      </h2>

      {!signedIn && <p className="feed-note">Sign in to submit evidence.</p>}

      <form className="upload-form" onSubmit={handleSubmit} noValidate>
        <fieldset disabled={!signedIn || busy}>
          <fieldset className="target-options">
            <legend>Publish as</legend>
            <label>
              <input
                type="radio"
                name="target"
                value="post"
                checked={target === 'post'}
                onChange={() => setTarget('post')}
              />
              Feed post
            </label>
            <label>
              <input
                type="radio"
                name="target"
                value="story"
                checked={target === 'story'}
                onChange={() => setTarget('story')}
              />
              Story (24 h)
            </label>
          </fieldset>

          <div className="field">
            <label htmlFor={textId}>{copy.text}</label>
            <textarea id={textId} name="text" rows={target === 'post' ? 3 : 1} maxLength={copy.max} />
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

          <button type="submit">{busy ? 'Uploading…' : copy.submit}</button>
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