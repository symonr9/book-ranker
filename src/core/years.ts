import type { Book } from './types';

const YEAR_SHELF = /^(19|20)\d{2}$/;

/** True for shelves named after a year, like the "2026" shelf many readers keep. */
export function isYearShelf(name: string): boolean {
  return YEAR_SHELF.test(name);
}

/**
 * The year a book was read: from Date Read, else from a shelf named after a year.
 * Goodreads often leaves Date Read empty, and many readers keep a shelf per year instead.
 */
export function bookYear(b: Book): number | undefined {
  if (b.dateRead) return Number(b.dateRead.slice(0, 4));
  const shelf = b.shelves.filter(isYearShelf).sort().pop();
  return shelf ? Number(shelf) : undefined;
}

/** Years present in a library, newest first, with how many books each has. */
export function yearsIn(books: readonly Book[]): Array<[number, number]> {
  const counts = new Map<number, number>();
  for (const b of books) {
    const y = bookYear(b);
    if (y) counts.set(y, (counts.get(y) ?? 0) + 1);
  }
  return [...counts].sort((a, b) => b[0] - a[0]);
}

/** Shelves to show as tags on a book: everything but the plain "read" shelf. */
export function shelfTags(b: Book): string[] {
  return b.shelves.filter((s) => s !== 'read');
}
