import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { auditWcagButtons, checkEnvLeaks } from './audits.js';

// Same audits without MCP, for CI and quick checks: npm run audit -- client/src
const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(process.env.AUDIT_ROOT ?? path.join(here, '..', '..'));
const dirs = process.argv.slice(2).length ? process.argv.slice(2) : ['client/src'];

let total = 0;
for (const dir of dirs) {
  const leaks = await checkEnvLeaks(root, dir);
  const wcag = await auditWcagButtons(root, dir);
  total += leaks.length + wcag.length;
  console.log(`${dir}: ${leaks.length} env-leak finding(s), ${wcag.length} WCAG finding(s)`);
  for (const f of [...leaks, ...wcag]) console.log(`  ${f.file}:${f.line} [${f.rule}] ${f.snippet}`);
}
process.exitCode = total === 0 ? 0 : 1;
