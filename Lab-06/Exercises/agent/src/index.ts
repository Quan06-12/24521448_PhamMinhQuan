import path from 'node:path';
import readline from 'node:readline/promises';
import { fileURLToPath } from 'node:url';
import { google } from '@ai-sdk/google';
import { createMCPClient } from '@ai-sdk/mcp';
import { StdioMCPTransport } from '@ai-sdk/mcp/mcp-stdio';
import type { ModelMessage, ToolSet } from 'ai';
import { createQaAgent, MAX_STEPS, pickBrowserTools } from './qaAgent.js';

// Lab 6 Ex 2.2 / Sprint 3 runner:
// - our audit MCP server (SDK v2, stdio) for code scans,
// - Playwright MCP (headless, isolated, localhost only) for a live accessibility check,
// - human approval in the terminal for every applyPatch call.
const here = path.dirname(fileURLToPath(import.meta.url));
const EXERCISES = path.resolve(here, '..', '..');
const MODEL = process.env.GEMINI_MODEL ?? 'gemini-2.5-flash';
const APP_URL = process.env.APP_URL ?? 'http://localhost:5173';
const USE_BROWSER = process.env.USE_PLAYWRIGHT_MCP !== 'false';

if (!process.env.GOOGLE_GENERATIVE_AI_API_KEY) {
  console.error('Set GOOGLE_GENERATIVE_AI_API_KEY in agent/.env (https://aistudio.google.com/apikey)');
  process.exit(1);
}

// Windows cannot spawn .cmd shims (npx, tsx) directly, so run each JS entry with this Node binary.
const audit = await createMCPClient({
  transport: new StdioMCPTransport({
    command: process.execPath,
    args: [
      path.join(EXERCISES, 'mcp-audit-server', 'node_modules', 'tsx', 'dist', 'cli.mjs'),
      path.join(EXERCISES, 'mcp-audit-server', 'src', 'index.ts'),
    ],
    env: { ...process.env, AUDIT_ROOT: EXERCISES } as Record<string, string>,
  }),
});

const browser = USE_BROWSER
  ? await createMCPClient({
      transport: new StdioMCPTransport({
        command: process.execPath,
        args: [
          path.join(here, '..', 'node_modules', '@playwright', 'mcp', 'cli.js'),
          '--headless',
          '--isolated',
          '--allowed-origins',
          new URL(APP_URL).origin,
        ],
      }),
    })
  : null;

const tools: ToolSet = {
  ...(await audit.tools()),
  ...(browser ? pickBrowserTools(await browser.tools()) : {}),
};
console.log(`[agent] model=${MODEL} tools: ${Object.keys(tools).join(', ')}, applyPatch (needs approval)`);

const agent = createQaAgent(google(MODEL), EXERCISES, tools);
const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
const task =
  process.argv.slice(2).join(' ') ||
  `Audit the client for secret leaks and WCAG button problems.${browser ? ` The app is running at ${APP_URL}.` : ''}`;
const messages: ModelMessage[] = [{ role: 'user', content: task }];

try {
  // Each round runs the bounded loop; if it paused on an approval request, ask the human, then resume.
  for (let round = 1; round <= 3; round++) {
    const result = await agent.generate({ messages });
    messages.push(...result.response.messages);
    const used = result.steps.flatMap((s) => s.toolCalls.map((c) => c.toolName));
    console.log(`\n[round ${round}] steps ${result.steps.length}/${MAX_STEPS}, tools: ${used.join(', ') || 'none'}`);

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
  await audit.close();
  await browser?.close();
}
