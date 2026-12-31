/** One book from an import. Only fields the app needs; reviews and private notes are never kept. */
export interface Book {
  /** Goodreads Book Id, or `h:` + a hash of normalized title and author when the file has none. */
  id: string;
  title: string;
  author: string;
  /** ISBN-13 or ISBN-10, digits only (X allowed last for ISBN-10), checksum-verified. */
  isbn13?: string;
  isbn10?: string;
  /** The user's own rating, 0 = not rated. */
  rating: 0 | 1 | 2 | 3 | 4 | 5;
  /** Goodreads "Exclusive Shelf", e.g. read, currently-reading, did-not-finish. */
  exclusiveShelf: string;
  /** All shelves the book is on, including the exclusive one. */
  shelves: string[];
  /** ISO date (YYYY-MM-DD) when present. */
  dateRead?: string;
  /** Set on re-import when the book no longer appears in the newest file. */
  missing?: boolean;
}

/**
 * The saved state is an append-only log of answers. The ranking is derived by replaying it.
 * - cmp: the pending book `a` was compared with ranked book `b`; `w` says who won.
 * - place: put `id` at global index `at` (insert from the queue, or move if already ranked).
 * - later: send a queued book to the back of the queue.
 * - out: leave a book out of the ranking.
 * - back: put a left-out book back at the front of the queue.
 */
export type Entry =
  | { t: 'cmp'; a: string; b: string; w: 'a' | 'b' }
  | { t: 'place'; id: string; at: number; auto?: true }
  | { t: 'later'; id: string }
  | { t: 'out'; id: string }
  | { t: 'back'; id: string };

/** What the UI filters on. */
export interface Filter {
  shelf?: string;
  rating?: number;
  /** A reading year, e.g. 2026: the year's ranking is the all-time ranking cut to that year's books. */
  year?: number;
}

export type TopN = 0 | 10 | 25;

/** The optional detailed ratings, one to five stars each. */
export const CATEGORIES = [
  { key: 'writing', label: 'Writing' },
  { key: 'story', label: 'Story or ideas' },
  { key: 'characters', label: 'Characters' },
  { key: 'pacing', label: 'Pacing' },
  { key: 'impact', label: 'Impact' },
] as const;
export type Category = (typeof CATEGORIES)[number]['key'];
export type Score = 1 | 2 | 3 | 4 | 5;
export const NOTE_MAX = 2000;

/**
 * The reader's own words and detailed ratings for one book. Kept beside the books and the log,
 * not in the log, so editing a note never changes the ranking or what undo does.
 * Kept in a Map keyed by book id, so an id can never collide with an object property.
 */
export interface Details {
  note?: string;
  scores?: Partial<Record<Category, Score>>;
}
export type DetailsMap = ReadonlyMap<string, Details>;
