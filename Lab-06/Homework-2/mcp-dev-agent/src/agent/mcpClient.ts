import path from 'node:path';
import { createMCPClient } from '@ai-sdk/mcp';
import { StdioMCPTransport } from '@ai-sdk/mcp/mcp-stdio';
import { PACKAGE_ROOT } from '../config.js';

// Spawns our MCP server over stdio. On Windows .cmd shims (npx, tsx) cannot be spawned directly,
// so the tsx CLI entry is run with the current Node binary.
export function connectDevServer(env: Record<string, string> = {}) {
  return createMCPClient({
    transport: new StdioMCPTransport({
      command: process.execPath,
      args: [path.join(PACKAGE_ROOT, 'node_modules', 'tsx', 'dist', 'cli.mjs'), path.join(PACKAGE_ROOT, 'src', 'server.ts')],
      env: { ...(process.env as Record<string, string>), ...env },
      stderr: 'inherit',
    }),
  });
}