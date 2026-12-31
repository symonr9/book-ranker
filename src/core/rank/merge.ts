import type { Book, Entry } from '../types';
import { normalizeKey } from '../import/normalize';
import { replay } from './replay';

export interface MergeResult {
  books: Book[];
  log: Entry[];
  added: number;
  /** Old ids that matched a new id by ISBN or title and author (an edition switch). */
  rematched: number;
  /** Ranked or left-out books kept from the old library that are not in the new file. */
  missing: number;
  /** Unranked books not in the new file, dropped (moved to to-read on Goodreads, say). */
  dropped: number;
  /** Old id to new id for the rematched books, so notes and ratings can follow them. */
  idMap: Map<string, string>;
}

function rewrite(e: Entry, map: ReadonlyMap<string, string>): Entry {
  const m = (id: string) => map.get(id) ?? id;
  switch (e.t) {
    case 'cmp':
      return { ...e, a: m(e.a), b: m(e.b) };
    default:
      return { ...e, id: m(e.id) };
  }
}

/**
 * Merge a newer import into the current library, keeping the ranking.
 * - A book still present by id is updated (title, rating, shelves may change).
 * - A book whose id vanished but whose ISBN, or normalized title and author, matches a new book
 *   is treated as the same book: Goodreads changes the id when a reader switches edition.
 *   The log is rewritten to the new id so its place is kept.
 * - Other vanished books are kept and marked missing if they were ranked or left out, so nothing
 *   ranked disappears silently. Unranked ones are dropped, so they stop coming up.
 * - New books join the queue (replay adds every unplaced book to the queue).
 */
export function mergeImport(oldBooks: readonly Book[], newBooks: readonly Book[], log: readonly Entry[]): MergeResult {
  const newIds = new Set(newBooks.map((b) => b.id));
  const byIsbn = new Map<string, string>();
  const byKey = new Map<string, string>();
  for (const b of newBooks) {
    if (b.isbn13) byIsbn.set(b.isbn13, b.id);
    if (b.isbn10) byIsbn.set(b.isbn10, b.id);
    byKey.set(normalizeKey(b.title, b.author), b.id);
  }
  const oldIds = new Set(oldBooks.map((b) => b.id));
  const map = new Map<string, string>();
  const claimed = new Set<string>();
  const kept: Book[] = [];
  const before = replay(oldBooks, log);
  const placed = new Set([...before.ranked, ...before.out]);
  let dropped = 0;
  for (const b of oldBooks) {
    if (newIds.has(b.id)) continue;
    const match =
      (b.isbn13 && byIsbn.get(b.isbn13)) ||
      (b.isbn10 && byIsbn.get(b.isbn10)) ||
      byKey.get(normalizeKey(b.title, b.author));
    // Only map onto a new id that wasn't already in the old library or claimed by another book.
    if (match && !oldIds.has(match) && !claimed.has(match)) {
      map.set(b.id, match);
      claimed.add(match);
    } else if (placed.has(b.id)) {
      kept.push({ ...b, missing: true });
    } else {
      dropped++;
    }
  }
  const books = [...newBooks.map((b) => ({ ...b, missing: undefined })), ...kept];
  const added = newBooks.filter((b) => !oldIds.has(b.id) && !claimed.has(b.id)).length;
  return {
    books,
    log: map.size ? log.map((e) => rewrite(e, map)) : [...log],
    added,
    rematched: map.size,
    missing: kept.length,
    dropped,
    idMap: map,
  };
}
