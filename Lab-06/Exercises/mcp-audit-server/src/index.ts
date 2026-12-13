import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { McpServer } from '@modelcontextprotocol/server';
import { serveStdio } from '@modelcontextprotocol/server/stdio';
import { z } from 'zod/v4';
import { auditWcagButtons, checkEnvLeaks, type Finding } from './audits.js';

// Audit root defaults to Lab-06/Exercises; tools can only read inside it.
const here = path.dirname(fileURLToPath(import.meta.url));
const AUDIT_ROOT = path.resolve(process.env.AUDIT_ROOT ?? path.join(here, '..', '..'));

const InputSchema = z.object({
  dir: z.string().min(1).describe('Folder to scan, relative to the audit root, e.g. "client/src" or "client/dist"'),
});
const OutputSchema = z.object({
  root: z.string(),
  dir: z.string(),
  count: z.number(),
  findings: z.array(
    z.object({ file: z.string(), line: z.number(), rule: z.string(), snippet: z.string() }),
  ),
});

function result(dir: string, findings: Finding[]) {
  const output = { root: AUDIT_ROOT, dir, count: findings.length, findings };
  const summary = findings.length === 0 ? `No findings in ${dir}` : `${findings.length} finding(s) in ${dir}`;
  return {
    content: [{ type: 'text' as const, text: `${summary}\n${JSON.stringify(findings, null, 2)}` }],
    structuredContent: output,
  };
}

// MCP SDK v2 (slides 13 & 26): McpServer + registerTool with Zod v4 schemas,
// read-only tools (annotations), served over stdio. No v1 server.tool(), no SSE transport.
function createServer() {
  const server = new McpServer({ name: 'lab6-audit-server', version: '1.0.0' });

  server.registerTool(
    'check_env_leaks',
    {
      title: 'Check env leaks',
      description: 'Scan a folder for storage secrets, private keys or credentialed URLs that must never ship to the browser.',
      inputSchema: InputSchema,
      outputSchema: OutputSchema,
      annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    },
    async ({ dir }) => result(dir, await checkEnvLeaks(AUDIT_ROOT, dir)),
  );

  server.registerTool(
    'audit_wcag_buttons',
    {
      title: 'Audit WCAG buttons',
      description: 'Scan JSX for clickable non-buttons, unlabelled icon buttons, images without alt, <center> and positive tabIndex.',
      inputSchema: InputSchema,
      outputSchema: OutputSchema,
      annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    },
    async ({ dir }) => result(dir, await auditWcagButtons(AUDIT_ROOT, dir)),
  );

  return server;
}

serveStdio(createServer);
// stdout carries the MCP protocol, so diagnostics go to stderr only.
console.error(`[lab6-audit-server] stdio ready, audit root: ${AUDIT_ROOT}`);
