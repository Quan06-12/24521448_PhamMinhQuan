import { serveStdio } from '@modelcontextprotocol/server/stdio';
import { loadConfig } from './config.js';
import { createDevServer } from './mcpServer.js';

// HW2 web-dev MCP server entry (SDK v2): served over stdio.
// stdout carries ONLY the JSON-RPC protocol, so every log line goes to stderr (slide 20 transport rule).
const config = loadConfig();

serveStdio(() => createDevServer(config));
console.error(
  `[lab6-hw2-dev-agent] stdio ready | scan root: ${config.scanRoot} | patch root: ${config.patchRoot} | ` +
    `allowed origins: ${config.allowedOrigins.join(', ')}`,
);