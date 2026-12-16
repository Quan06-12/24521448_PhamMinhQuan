import { randomBytes } from 'node:crypto';
import { isStepCount, ToolLoopAgent, type LanguageModel, type ToolSet } from 'ai';

// Slide 20/31 governance: a hard step bound and a human gate on the only mutating tool.
export const MAX_STEPS = 15;
export const MUTATING_TOOL = 'propose_a11y_patch';
export const READ_ONLY_TOOLS = ['scan_env_secrets', 'audit_wcag_route'] as const;

export const INSTRUCTIONS = [
  'You are a web-dev QA agent with three MCP tools.',
  '1. Call scan_env_secrets on the folders you are given and report each finding as file:line rule severity.',
  '2. Call audit_wcag_route on the URL you are given and list each violation (id, impact, target).',
  '3. For each concrete violation in the patchable file, call propose_a11y_patch with the smallest exact',
  '   find/replace (for example add alt text, an aria-label, lang="en", or fix the heading level).',
  '   A human reviews every patch; if one is rejected, do not retry the same change.',
  '4. After patches were applied, call audit_wcag_route again to confirm the fix.',
  'Never invent findings: only report what the tools returned. Finish with a short summary.',
].join('\n');

// Only the three expected tools are passed to the model, whatever else the MCP server exposes.
export function pickDevTools(all: ToolSet): ToolSet {
  const allowed = new Set<string>([...READ_ONLY_TOOLS, MUTATING_TOOL]);
  return Object.fromEntries(Object.entries(all).filter(([name]) => allowed.has(name)));
}

// Bounded, self-healing QA agent (HW2):
// - stopWhen: isStepCount(15) caps the tool loop,
// - toolApproval marks propose_a11y_patch as 'user-approval', so the loop pauses and returns an
//   approval request instead of editing files on its own,
// - approval requests are HMAC-signed with a per-run secret, so a forged approval cannot be replayed.
// `maxSteps` lets the runner pass the budget that is left after an approval pause, so all rounds
// of one task together never exceed MAX_STEPS.
export function createDevAgent(
  model: LanguageModel,
  tools: ToolSet,
  options: { maxSteps?: number; approvalSecret?: Uint8Array } = {},
) {
  const maxSteps = Math.min(options.maxSteps ?? MAX_STEPS, MAX_STEPS);
  return new ToolLoopAgent({
    model,
    instructions: INSTRUCTIONS,
    tools: pickDevTools(tools),
    stopWhen: isStepCount(maxSteps),
    toolApproval: { [MUTATING_TOOL]: 'user-approval' },
    experimental_toolApprovalSecret: options.approvalSecret ?? randomBytes(32),
  });
}