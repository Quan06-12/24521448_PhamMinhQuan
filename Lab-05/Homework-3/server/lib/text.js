// Remove control and zero-width characters, collapse spaces (chat text is untrusted input).
const INVISIBLE = new Set([0x200b, 0x200c, 0x200d, 0x200e, 0x200f, 0x2060, 0xfeff]);

export function cleanText(input) {
  if (typeof input !== 'string') return '';
  return Array.from(input)
    .filter((ch) => {
      const code = ch.codePointAt(0);
      if (code === 10) return true; // keep newlines
      if (code < 32 || code === 127) return false;
      return !INVISIBLE.has(code);
    })
    .join('')
    .replace(/[ \t]+/g, ' ')
    .trim();
}