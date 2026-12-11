// WebMCP helpers. The current draft exposes document.modelContext; older drafts and
// Chrome's early preview use navigator.modelContext, so detect both.
export function getModelContext() {
  if (typeof document !== 'undefined' && document.modelContext) return document.modelContext;
  if (typeof navigator !== 'undefined' && navigator.modelContext) return navigator.modelContext;
  return import.meta.env.DEV ? devShim() : null;
}

// Registers tools and returns a cleanup that unregisters them (AbortSignal or unregisterTool).
export function registerTools(mc, tools) {
  const controller = new AbortController();
  for (const tool of tools) mc.registerTool(tool, { signal: controller.signal });
  return () => {
    controller.abort(); // newer drafts unregister via the signal
    for (const tool of tools) {
      try {
        mc.unregisterTool?.(tool.name); // older drafts
      } catch {
        // already removed by the signal
      }
    }
  };
}

// Dev-only stand-in so tools can be tested from the console in browsers without WebMCP:
//   await __webmcp.call('searchEvidenceClips', { player: 'Himass' })
let shim;
function devShim() {
  if (shim) return shim;
  const tools = new Map();
  const client = { requestUserInteraction: (cb) => cb() }; // runs the page's own consent UI
  shim = {
    registerTool: (tool) => tools.set(tool.name, tool),
    unregisterTool: (name) => tools.delete(name),
    list: () => [...tools.values()].map(({ name, annotations }) => ({ name, ...annotations })),
    call: (name, input = {}) => {
      const tool = tools.get(name);
      if (!tool) throw new Error(`Tool not registered: ${name}`);
      return tool.execute(input, client);
    },
  };
  window.__webmcp = shim;
  return shim;
}