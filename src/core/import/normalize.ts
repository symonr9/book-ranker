/** Lower-case, strip accents, punctuation and series suffixes like "(Mistborn, #1)". */
export function normalizeText(s: string): string {
  return s
    .normalize('NFKD')
    .replace(/\p{M}+/gu, '')
    .toLowerCase()
    .replace(/\s*\([^)]*#\s*[\d.]+[^)]*\)\s*$/u, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

export function normalizeKey(title: string, author: string): string {
  return `${normalizeText(title)}|${normalizeText(author)}`;
}

/** Short, stable id for books without a Goodreads id (FNV-1a, 32-bit, base 36). */
export function hashId(title: string, author: string): string {
  let h = 0x811c9dc5;
  for (const ch of normalizeKey(title, author)) {
    h ^= ch.codePointAt(0)!;
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return `h:${h.toString(36)}`;
}

/** Title without a trailing series note, for the share picture. */
export function shortTitle(title: string): string {
  return title.replace(/\s*\([^)]*#\s*[\d.]+[^)]*\)\s*$/u, '').trim() || title;
}

/** Remove control and bidi-override characters so imported text can't reorder the page. */
export function cleanText(s: string, max = 300, multiline = false): string {
  if (multiline) {
    // Notes keep their line breaks (at most one blank line in a row); everything else as below.
    return s
      .replace(/\r\n?/gu, '\n')
      .replace(/[\u0000-\u0009\u000b-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/gu, ' ')
      .split('\n')
      .map((l) => l.replace(/\s+/gu, ' ').trim())
      .join('\n')
      .replace(/\n{3,}/gu, '\n\n')
      .trim()
      .slice(0, max);
  }
  return s
    .replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/gu, ' ')
    .replace(/\s+/gu, ' ')
    .trim()
    .slice(0, max);
}
