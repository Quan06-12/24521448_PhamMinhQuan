// Text that may come from an agent (which may have read untrusted chat or web content).
// Reject instructions, markup and links instead of trying to "clean" them.
const BLOCKED = [
  [/ignore\s+(all|any|the)?\s*(previous|prior|above)\s+(instructions|rules|messages)/i, 'prompt-injection phrase'],
  [/\b(system\s+prompt|developer\s+message|you\s+are\s+now)\b/i, 'role-override phrase'],
  [/<\s*\/?\s*[a-z][^>]*>/i, 'HTML/markup'],
  [/\bjavascript:|data:text\/html/i, 'script URL'],
  [/https?:\/\/|www\./i, 'link (appeals may not contain URLs)'],
  [/\b(api[_-]?key|password|secret|bearer\s+[a-z0-9._-]{10,})\b/i, 'credential-like content'],
];

// Zero-width and bidi marks that can hide text from the human reviewing the consent dialog.
const INVISIBLE = new Set([0x200b, 0x200c, 0x200d, 0x200e, 0x200f, 0x2060, 0xfeff]);

export function sanitizeText(text) {
  const kept = Array.from(text)
    .filter((ch) => {
      const code = ch.codePointAt(0);
      if (code === 9 || code === 10) return true; // keep tab and newline
      if (code < 32 || code === 127) return false; // drop other control characters
      return !INVISIBLE.has(code);
    })
    .join('');
  return kept.replace(/[ \t]+/g, ' ').trim();
}

export function checkInjection(text) {
  for (const [pattern, reason] of BLOCKED) {
    if (pattern.test(text)) return { ok: false, reason };
  }
  return { ok: true };
}