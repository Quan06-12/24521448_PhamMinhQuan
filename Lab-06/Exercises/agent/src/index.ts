import path from 'node:path';
import readline from 'node:readline/promises';
import { fileURLToPath } from 'node:url';
import { google } from '@ai-sdk/google';
import { createMCPClient } from '@ai-sdk/mcp';
import { StdioMCPTransport } from '@ai-sdk/mcp/mcp-stdio';
import { ToolLoopAgent, stepCountIs, tool, type ModelMessage } from 'ai';
import { z } from 'zod';
import { applyPatchToFile } from './applyPatch.js';

// Lab 6 Ex 2.2 / Sprint 3: bounded web-dev QA agent (slides 14 & 26).
// - Read-only audit tools come from our MCP server over stdio (SDK v2).
// - The only mutating tool, applyPatch, needs explicit human approval (needsApproval).
// - The loop is capped with stopWhen: stepCountIs(MAX_STEPS) - no unbounded maxSteps loops.
const here = path.dirname(fileURLToPath(import.meta.url));
const EXERCISES = path.resolve(here, '..', '..');
const MAX_STEPS = 6;
const MODEL = process.env.GEMINI_MODEL ?? 'gemini-2.5-flash';

if (!process.env.GOOGLE_GENERATIVE_AI_API_KEY) {
  console.error('Set GOOGLE_GENERATIVE_AI_API_KEY in agent/.env (https://aistudio.google.com/apikey)');
  process.exit(1);
}

// Windows cannot spawn the npx/tsx .cmd shims directly, so run tsx's JS entry with this Node binary.
const tsxCli = path.join(EXERCISES, 'mcp-audit-server', 'node_modules', 'tsx', 'dist', 'cli.mjs');
const mcp = await createMCPClient({
  transport: new StdioMCPTransport({
    command: process.execPath,
    args: [tsxCli, path.join(EXERCISES, 'mcp-audit-server', 'src', 'index.ts')],
    env: { ...process.env, AUDIT_ROOT: EXERCISES } as Record<string, string>,
  }),
});

const auditTools = await mcp.tools(); // check_env_leaks, audit_wcag_buttons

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
  execute: async ({ file, find, replace }) => applyPatchToFile(EXERCISES, file, find, replace),
});

const agent = new ToolLoopAgent({
  model: google(MODEL),
  instructions:
    'You are a QA agent for a React 19 + Express app. Use check_env_leaks on "client/src" and "client/dist", ' +
    'and audit_wcag_buttons on "client/src". Report every finding as file:line rule. Only call applyPatch for a ' +
    'concrete finding, with the smallest possible exact find/replace. Finish with a short summary.',
  tools: { ...auditTools, applyPatch },
  stopWhen: stepCountIs(MAX_STEPS),
});

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
const task = process.argv.slice(2).join(' ') || 'Audit the client for secret leaks and WCAG button problems.';
const messages: ModelMessage[] = [{ role: 'user', content: task }];

try {
  // Each round: run the bounded loop; if it paused on an approval request, ask the human, then resume.
  for (let round = 1; round <= 3; round++) {
    const result = await agent.generate({ messages });
    messages.push(...result.response.messages);
    console.log(`\n[round ${round}] steps used: ${result.steps.length}/${MAX_STEPS}`);

    const approvals = result.content.filter((part) => part.type === 'tool-approval-request');
    if (approvals.length === 0) {
      console.log(`\n${result.text}`);
      break;
    }

    const responses = [];
    for (const request of approvals) {
      console.log(`\nAgent wants to call ${request.toolCall.toolName}:`);
      console.log(JSON.stringify(request.toolCall.input, null, 2));
      const answer = (await rl.question('Approve this change? (y/N) ')).trim().toLowerCase();
      responses.push({
        type: 'tool-approval-response' as const,
        approvalId: request.approvalId,
        approved: answer === 'y',
        ...(answer === 'y' ? {} : { reason: 'Rejected by the human reviewer' }),
      });
    }
    messages.push({ role: 'tool', content: responses });
  }
} finally {
  rl.close();
  await mcp.close();
}
