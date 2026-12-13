import { ToolLoopAgent, stepCountIs, tool, type LanguageModel, type ToolSet } from 'ai';
import { z } from 'zod';
import { applyPatchToFile } from './applyPatch.js';

export const MAX_STEPS = 6;

// Playwright MCP exposes ~25 tools; the agent only gets these read-only ones
// (no browser_evaluate / run_code_unsafe / file_upload / fill_form).
export const BROWSER_TOOL_ALLOWLIST = [
  'browser_navigate',
  'browser_snapshot',
  'browser_press_key',
  'browser_console_messages',
  'browser_close',
] as const;

export function pickBrowserTools(all: ToolSet): ToolSet {
  return Object.fromEntries(
    Object.entries(all).filter(([name]) => (BROWSER_TOOL_ALLOWLIST as readonly string[]).includes(name)),
  );
}

export const INSTRUCTIONS =
  'You are a QA agent for a React 19 + Express app. Use check_env_leaks on "client/src" and "client/dist", ' +
  'and audit_wcag_buttons on "client/src". If browser tools are available, open the running app URL you are ' +
  'given, take an accessibility snapshot and press Tab to confirm the skip link is the first focus stop. ' +
  'Report every finding as file:line rule. Only call applyPatch for a concrete finding, with the smallest ' +
  'possible exact find/replace. Finish with a short summary.';

// Bounded web-dev QA agent (Lab 6 Ex 2.2, slides 14 & 26):
// read-only audit/browser tools + ONE mutating tool that always needs human approval,
// and a hard step cap (stopWhen) instead of an unbounded loop.
export function createQaAgent(model: LanguageModel, exercisesRoot: string, readOnlyTools: ToolSet) {
  const applyPatch = tool({
    description:
      'Replace one exact snippet in a file under client/src. Use only to fix a reported finding. A human must approve every call.',
    inputSchema: z.object({
      file: z.string().describe('Path relative to Lab-06/Exercises, e.g. client/src/components/X.tsx'),
      find: z.string().min(1).describe('Exact text to replace (must occur once)'),
      replace: z.string().describe('Replacement text'),
      reason: z.string().describe('Which finding this fixes'),
    }),
    needsApproval: true,
    execute: async ({ file, find, replace }) => applyPatchToFile(exercisesRoot, file, find, replace),
  });

  return new ToolLoopAgent({
    model,
    instructions: INSTRUCTIONS,
    tools: { ...readOnlyTools, applyPatch },
    stopWhen: stepCountIs(MAX_STEPS),
  });
}
