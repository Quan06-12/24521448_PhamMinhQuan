import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

// Bounded file edit used by the approval-gated applyPatch tool.
// Only files under ROOT/client/src, only an exact, single occurrence of `find`.
export async function applyPatchToFile(root: string, file: string, find: string, replace: string): Promise<string> {
  const allowed = path.resolve(root, 'client', 'src');
  const target = path.resolve(root, file);
  const rel = path.relative(allowed, target);
  if (rel.startsWith('..') || path.isAbsolute(rel)) throw new Error(`Refused: ${file} is outside client/src`);
  if (!/\.(tsx?|css)$/.test(target)) throw new Error('Refused: only .ts, .tsx or .css files can be patched');

  const source = await readFile(target, 'utf8');
  const count = source.split(find).length - 1;
  if (count !== 1) throw new Error(`Refused: "find" must match exactly once (matched ${count} times)`);

  await writeFile(target, source.replace(find, replace), 'utf8');
  return `Patched ${path.relative(root, target)}`;
}
