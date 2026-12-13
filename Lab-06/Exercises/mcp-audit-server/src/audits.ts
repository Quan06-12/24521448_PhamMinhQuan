import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';

export interface Finding {
  file: string;
  line: number;
  rule: string;
  snippet: string;
}

const SKIP_DIRS = new Set(['node_modules', '.git', 'coverage', '.vite']);

// Read-only, path-bounded walk: callers can never leave AUDIT_ROOT (no ../ traversal).
export function resolveInside(root: string, relative: string): string {
  const target = path.resolve(root, relative);
  const rel = path.relative(root, target);
  if (rel.startsWith('..') || path.isAbsolute(rel)) throw new Error(`Path "${relative}" is outside the audit root`);
  return target;
}

async function* walk(dir: string, exts: RegExp): AsyncGenerator<string> {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (!SKIP_DIRS.has(entry.name)) yield* walk(full, exts);
    } else if (exts.test(entry.name)) {
      yield full;
    }
  }
}

async function scan(root: string, dir: string, exts: RegExp, rules: Array<[string, RegExp]>): Promise<Finding[]> {
  const findings: Finding[] = [];
  const start = resolveInside(root, dir);
  for await (const file of walk(start, exts)) {
    const lines = (await readFile(file, 'utf8')).split(/\r?\n/);
    lines.forEach((text, i) => {
      if (/^\s*(\/\/|\/\*|\*)/.test(text)) return; // comments are not shipped code
      for (const [rule, pattern] of rules) {
        if (pattern.test(text)) {
          findings.push({ file: path.relative(root, file), line: i + 1, rule, snippet: text.trim().slice(0, 120) });
        }
      }
    });
  }
  return findings;
}

// Secrets that must never reach browser code or the built bundle (slide 12: zero bundle leaks).
const LEAK_RULES: Array<[string, RegExp]> = [
  ['storage-secret-name', /\b(CLOUDINARY_API_SECRET|PUSHER_SECRET|R2_SECRET_ACCESS_KEY|AWS_SECRET_ACCESS_KEY)\b/],
  ['vite-secret-var', /\bVITE_[A-Z0-9_]*(SECRET|PRIVATE|PASSWORD)[A-Z0-9_]*\b/],
  ['private-key-block', /-----BEGIN [A-Z ]*PRIVATE KEY-----/],
  ['mongo-uri-with-password', /mongodb(\+srv)?:\/\/[^:\s/]+:[^@\s]+@/],
  ['cloudinary-url-with-secret', /cloudinary:\/\/\d+:[^@\s]+@/],
];

export function checkEnvLeaks(root: string, dir: string): Promise<Finding[]> {
  return scan(root, dir, /\.(ts|tsx|js|jsx|mjs|html|json)$/, LEAK_RULES);
}

// WCAG 2.2 AA smells in JSX (slides 7-9): clickable divs, unlabelled icon buttons, images without alt.
const WCAG_RULES: Array<[string, RegExp]> = [
  ['clickable-non-button', /<(div|span|li)\b[^>]*\bonClick=/],
  ['self-closing-button-without-label', /<button\b(?![^>]*\baria-label=)[^>]*\/>/],
  ['img-without-alt', /<img\b(?![^>]*\balt=)[^>]*>/],
  ['center-tag', /<center\b/],
  ['positive-tabindex', /tabIndex=\{?["']?[1-9]/],
];

export function auditWcagButtons(root: string, dir: string): Promise<Finding[]> {
  return scan(root, dir, /\.(tsx|jsx|html)$/, WCAG_RULES);
}
