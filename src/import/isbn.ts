/**
 * Goodreads writes ISBNs as ="0123456789" so spreadsheets keep leading zeros. Excel may also turn
 * them into numbers like 9.78014E+12. Return a checksum-valid ISBN or undefined.
 */
export function cleanIsbn(raw: string | undefined): string | undefined {
  if (!raw) return undefined;
  const s = raw.replace(/^="?|"$/g, '').replace(/[\s-]/g, '').toUpperCase();
  if (/^\d{13}$/.test(s)) return validIsbn13(s) ? s : undefined;
  if (/^\d{9}[\dX]$/.test(s)) return validIsbn10(s) ? s : undefined;
  return undefined;
}

export function validIsbn13(s: string): boolean {
  let sum = 0;
  for (let i = 0; i < 13; i++) sum += Number(s[i]) * (i % 2 ? 3 : 1);
  return sum % 10 === 0;
}

export function validIsbn10(s: string): boolean {
  let sum = 0;
  for (let i = 0; i < 10; i++) {
    const c = s[i]!;
    const v = c === 'X' ? (i === 9 ? 10 : NaN) : Number(c);
    sum += v * (10 - i);
  }
  return Number.isFinite(sum) && sum % 11 === 0;
}
