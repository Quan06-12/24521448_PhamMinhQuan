import { mkdtemp, mkdir, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import { auditWcagButtons, checkEnvLeaks, resolveInside } from '../audits.js';

let root = '';

beforeAll(async () => {
  root = await mkdtemp(path.join(tmpdir(), 'lab6-audit-'));
  await mkdir(path.join(root, 'client', 'src'), { recursive: true });
  await writeFile(
    path.join(root, 'client', 'src', 'Bad.tsx'),
    [
      'const leak = import.meta.env.VITE_CLOUDINARY_API_SECRET;',
      'export const Bad = () => <div onClick={() => 1}><img src="a.png" /></div>;',
      '// <center> inside a comment is ignored',
    ].join('\n'),
  );
  await writeFile(
    path.join(root, 'client', 'src', 'Good.tsx'),
    'export const Good = () => <button type="button" aria-pressed={false}>Like</button>;',
  );
});

describe('check_env_leaks', () => {
  it('finds a secret-looking VITE_ variable', async () => {
    const findings = await checkEnvLeaks(root, 'client/src');
    expect(findings.map((f) => f.rule)).toContain('vite-secret-var');
    expect(findings.every((f) => f.file.endsWith('Bad.tsx'))).toBe(true);
  });
});

describe('audit_wcag_buttons', () => {
  it('flags clickable div and img without alt, not comments or real buttons', async () => {
    const rules = (await auditWcagButtons(root, 'client/src')).map((f) => f.rule).sort();
    expect(rules).toEqual(['clickable-non-button', 'img-without-alt']);
  });
});

describe('resolveInside', () => {
  it('refuses paths that escape the audit root', () => {
    expect(() => resolveInside(root, '../..')).toThrow(/outside the audit root/);
  });
});
