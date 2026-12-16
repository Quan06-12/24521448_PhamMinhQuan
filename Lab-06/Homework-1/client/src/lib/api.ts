import { z } from 'zod';
import { PostSchema, type Post } from '../types/post';
import { auth } from './firebase';

const API = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:5001';

// ---------- Response contracts (every network response is parsed, never trusted) ----------
const SignResponseSchema = z.object({
  uploadUrl: z.url(),
  fields: z.record(z.string(), z.union([z.string(), z.number(), z.boolean()])),
  expiresAt: z.iso.datetime(),
});
export type SignResponse = z.infer<typeof SignResponseSchema>;

const CloudinaryResultSchema = z.object({
  secure_url: z.url(),
  public_id: z.string(),
  bytes: z.number(),
});

const ErrorBodySchema = z.object({ error: z.string() });

// ---------- Helpers ----------
async function bearer(forceRefresh = false): Promise<string> {
  const user = auth?.currentUser;
  if (!user) throw new Error('Please sign in first');
  // forceRefresh picks up a displayName set right after sign-up (token "name" claim).
  return user.getIdToken(forceRefresh);
}

// Checks res.ok BEFORE reading the body and turns server errors into readable messages.
async function readJson<T>(res: Response, schema: z.ZodType<T>): Promise<T> {
  const body: unknown = await res.json().catch(() => null);
  if (!res.ok) {
    const parsed = ErrorBodySchema.safeParse(body);
    throw new Error(parsed.success ? parsed.data.error : `Request failed: HTTP ${res.status}`);
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success) throw new Error('Unexpected response from the server');
  return parsed.data;
}

// ---------- Step 1: ask our API for a signature (401 / 400 come back as errors) ----------
export async function requestSignature(file: File, signal?: AbortSignal): Promise<SignResponse> {
  const res = await fetch(`${API}/api/v2/media/sign`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${await bearer()}` },
    body: JSON.stringify({ mimeType: file.type, size: file.size }),
    ...(signal ? { signal } : {}),
  });
  return readJson(res, SignResponseSchema);
}

// ---------- Step 2: send the bytes straight to Cloudinary (never through our server) ----------
// XMLHttpRequest because fetch has no upload-progress events.
export function uploadToCloudinary(
  sign: SignResponse,
  file: File,
  onProgress: (percent: number) => void,
  signal?: AbortSignal,
): Promise<string> {
  return new Promise((resolve, reject) => {
    // Native browser FormData: the browser writes the multipart boundary itself.
    const form = new FormData();
    for (const [key, value] of Object.entries(sign.fields)) form.append(key, String(value));
    form.append('file', file);

    const xhr = new XMLHttpRequest();
    xhr.open('POST', sign.uploadUrl);
    xhr.responseType = 'json';

    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) onProgress(Math.round((e.loaded / e.total) * 100));
    };
    xhr.onload = () => {
      const body: unknown = xhr.response;
      if (xhr.status < 200 || xhr.status >= 300) {
        // Cloudinary errors look like { error: { message } }, e.g. "Invalid Signature".
        const message = z.object({ error: z.object({ message: z.string() }) }).safeParse(body);
        reject(new Error(message.success ? `Cloudinary: ${message.data.error.message}` : `Upload failed: HTTP ${xhr.status}`));
        return;
      }
      const parsed = CloudinaryResultSchema.safeParse(body);
      if (parsed.success) resolve(parsed.data.secure_url);
      else reject(new Error('Unexpected response from Cloudinary'));
    };
    xhr.onerror = () => reject(new Error('Network error while uploading'));
    xhr.onabort = () => reject(new DOMException('Upload cancelled', 'AbortError'));
    signal?.addEventListener('abort', () => xhr.abort(), { once: true });

    xhr.send(form);
  });
}

// ---------- Step 3: save only the CDN URL + caption in MongoDB ----------
export async function createPost(input: { caption: string; mediaUrl: string }): Promise<Post> {
  const res = await fetch(`${API}/api/v2/posts`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${await bearer(true)}` },
    body: JSON.stringify(input),
  });
  return readJson(res, PostSchema);
}

// Full pipeline used by the evidence form: sign -> direct upload -> persist metadata.
export async function publishEvidence(
  input: { caption: string; file: File },
  onProgress: (percent: number) => void,
  signal?: AbortSignal,
): Promise<Post> {
  const sign = await requestSignature(input.file, signal);
  const mediaUrl = await uploadToCloudinary(sign, input.file, onProgress, signal);
  return createPost({ caption: input.caption, mediaUrl });
}