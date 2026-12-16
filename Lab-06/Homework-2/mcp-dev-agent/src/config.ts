import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Package root (Lab-06/Homework-2/mcp-dev-agent); every relative setting is resolved from here.
export const PACKAGE_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const fromPackage = (value: string | undefined, fallback: string) =>
  path.resolve(PACKAGE_ROOT, value && value.trim() ? value : fallback);

export interface DevAgentConfig {
  scanRoot: string; // scan_env_secrets may only read inside this folder
  patchRoot: string; // propose_a11y_patch may only write inside this folder
  allowedOrigins: string[]; // audit_wcag_route may only open these origins
  chromePath: string | undefined;
}

// Read once at startup. The server never takes these from a tool call, so a model cannot widen its own scope.
export function loadConfig(env: NodeJS.ProcessEnv = process.env): DevAgentConfig {
  const origins = (env['AUDIT_ALLOWED_ORIGINS'] ?? 'http://127.0.0.1:5180,http://localhost:5173')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean)
    .map((o) => new URL(o).origin);
  const chrome = env['CHROME_PATH']?.trim();
  return {
    scanRoot: fromPackage(env['SCAN_ROOT'], '../../Homework-1'),
    patchRoot: fromPackage(env['PATCH_ROOT'], '.sandbox/broken-page'),
    allowedOrigins: origins,
    chromePath: chrome ? chrome : undefined,
  };
}