import { mkdtemp, mkdir, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { tool } from 'ai';
import { MockLanguageModelV4 } from 'ai/test';
import { beforeEach, describe, expect, it } from 'vitest';
import { z } from 'zod';
import { createQaAgent, MAX_STEPS, pickBrowserTools } from '../qaAgent.js';

const usage = {
  inputTokens: { total: 1, noCache: 1, cacheRead: 0, cacheWrite: 0 },
  outputTokens: { total: 1, text: 1, reasoning: 0 },
};

// A fake model that always asks for the same tool call, so no API key or network is needed.
function modelAlwaysCalling(toolName: string, input: object) {
  let n = 0;
  return new MockLanguageModelV4({
    doGenerate: async () => ({
      content: [{ type: 'tool-call' as const, toolCallId: `call-${++n}`, toolName, input: JSON.stringify(input) }],
      finishReason: { unified: 'tool-calls' as const, raw: 'tool_calls' },
      usage,
      warnings: [],
    }),
  });
}

let root = '';
let target = '';

beforeEach(async () => {
  root = await mkdtemp(path.join(tmpdir(), 'lab6-agent-'));
  await mkdir(path.join(root, 'client', 'src'), { recursive: true });
  target = path.join(root, 'client', 'src', 'Card.tsx');
  await writeFile(target, 'export const C = () => <div onClick={go}>Like</div>;');
});

describe('QA agent safety rails', () => {
  it('pauses for human approval and does NOT edit the file on its own', async () => {
    const agent = createQaAgent(
      modelAlwaysCalling('applyPatch', {
        file: 'client/src/Card.tsx',
        find: '<div onClick={go}>Like</div>',
        replace: '<button type="button" onClick={go}>Like</button>',
        reason: 'clickable-non-button',
      }),
      root,
      {},
    );

    const result = await agent.generate({ prompt: 'fix the finding' });

    const approvals = result.content.filter((p) => p.type === 'tool-approval-request');
    expect(approvals).toHaveLength(1);
    expect(approvals[0]?.toolCall.toolName).toBe('applyPatch');
    expect(await readFile(target, 'utf8')).toContain('<div onClick={go}>'); // unchanged
  });

  it('stops after MAX_STEPS even if the model never stops calling tools', async () => {
    const ping = tool({ description: 'read-only ping', inputSchema: z.object({}), execute: async () => 'pong' });
    const agent = createQaAgent(modelAlwaysCalling('ping', {}), root, { ping });

    const result = await agent.generate({ prompt: 'loop forever' });

    expect(result.steps).toHaveLength(MAX_STEPS);
  });

  it('only exposes read-only Playwright MCP tools', () => {
    const fake = Object.fromEntries(
      ['browser_navigate', 'browser_snapshot', 'browser_evaluate', 'browser_run_code_unsafe', 'browser_file_upload'].map(
        (name) => [name, tool({ description: name, inputSchema: z.object({}), execute: async () => '' })],
      ),
    );
    expect(Object.keys(pickBrowserTools(fake)).sort()).toEqual(['browser_navigate', 'browser_snapshot']);
  });
});
