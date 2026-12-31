import Papa from 'papaparse';
import type { Book } from '../types';
import { cleanIsbn } from './isbn';
import { cleanText, hashId } from './normalize';

export const MAX_BYTES = 20 * 1024 * 1024;
export const MAX_ROWS = 20_000;

/** Columns we read. Everything else, including My Review and Private Notes, is ignored. */
const COLS = {
  id: 'Book Id',
  title: 'Title',
  author: 'Author',
  isbn: 'ISBN',
  isbn13: 'ISBN13',
  rating: 'My Rating',
  dateRead: 'Date Read',
  shelves: 'Bookshelves',
  exclusive: 'Exclusive Shelf',
} as const;

export type ImportError =
  | { kind: 'too-big'; bytes: number }
  | { kind: 'too-many-rows'; rows: number }
  | { kind: 'not-goodreads'; missing: string[] }
  | { kind: 'empty' }
  | { kind: 'unreadable'; message: string };

export interface ImportResult {
  books: Book[];
  /** Shelves found, with how many books each holds; exclusive shelves first. */
  shelves: Array<{ name: string; count: number; exclusive: boolean }>;
  /** Rows skipped because they had no title. */
  skipped: number;
  /** True when ISBNs or dates look like a spreadsheet rewrote the file. */
  spreadsheetEdited: boolean;
  /** Same Book Id seen more than once; kept once. */
  duplicates: number;
}

export function friendlyError(e: ImportError): string {
  switch (e.kind) {
    case 'too-big':
      return `That file is ${(e.bytes / 1024 / 1024).toFixed(1)} MB. Book Ranker reads files up to 20 MB.`;
    case 'too-many-rows':
      return `That file has ${e.rows.toLocaleString()} rows. Book Ranker reads up to 20,000 books.`;
    case 'not-goodreads':
      return `This doesn't look like a Goodreads export. It's missing these columns: ${e.missing.join(', ')}.`;
    case 'empty':
      return 'That file has no books in it.';
    case 'unreadable':
      return `Book Ranker couldn't read that file (${e.message}).`;
  }
}

function toDate(raw: string | undefined): string | undefined {
  const m = raw?.trim().match(/^(\d{4})[/-](\d{1,2})[/-](\d{1,2})$/);
  if (!m) return undefined;
  const [, y, mo, d] = m;
  return `${y}-${mo!.padStart(2, '0')}-${d!.padStart(2, '0')}`;
}

function toShelf(s: string): string {
  return cleanText(s, 60).toLowerCase();
}

/** Parse Goodreads CSV text into books. Pure: no DOM, no network. */
export function parseGoodreads(text: string): { ok: true; value: ImportResult } | { ok: false; error: ImportError } {
  if (text.length > MAX_BYTES) return { ok: false, error: { kind: 'too-big', bytes: text.length } };
  let parsed: Papa.ParseResult<Record<string, string>>;
  try {
    parsed = Papa.parse<Record<string, string>>(text.replace(/^\uFEFF/, ''), {
      header: true,
      skipEmptyLines: 'greedy',
      preview: MAX_ROWS + 1,
      transformHeader: (h) => h.trim(),
    });
  } catch (err) {
    return { ok: false, error: { kind: 'unreadable', message: String(err).slice(0, 80) } };
  }
  const fields = parsed.meta.fields ?? [];
  const required = [COLS.title, COLS.author];
  const missing = required.filter((c) => !fields.includes(c));
  if (missing.length) return { ok: false, error: { kind: 'not-goodreads', missing } };
  if (parsed.data.length > MAX_ROWS) return { ok: false, error: { kind: 'too-many-rows', rows: parsed.data.length } };

  const seen = new Set<string>();
  const books: Book[] = [];
  const shelfCount = new Map<string, number>();
  const exclusiveNames = new Set<string>();
  let skipped = 0;
  let duplicates = 0;
  let spreadsheetEdited = false;

  for (const row of parsed.data) {
    const title = cleanText(row[COLS.title] ?? '');
    if (!title) {
      skipped++;
      continue;
    }
    const author = cleanText(row[COLS.author] ?? '', 200);
    const rawId = (row[COLS.id] ?? '').trim();
    const id = /^\d{1,12}$/.test(rawId) ? rawId : hashId(title, author);
    if (seen.has(id)) {
      duplicates++;
      continue;
    }
    seen.add(id);

    const rawIsbn13 = row[COLS.isbn13];
    if (rawIsbn13 && /E\+/i.test(rawIsbn13)) spreadsheetEdited = true;
    const isbn13 = cleanIsbn(rawIsbn13);
    const isbn10 = cleanIsbn(row[COLS.isbn]);
    const r = Number.parseInt(row[COLS.rating] ?? '0', 10);
    const rating = (r >= 1 && r <= 5 ? r : 0) as Book['rating'];
    const rawDate = row[COLS.dateRead];
    const dateRead = toDate(rawDate);
    if (rawDate?.trim() && !dateRead) spreadsheetEdited = true;

    const exclusiveShelf = toShelf(row[COLS.exclusive] ?? '') || 'read';
    exclusiveNames.add(exclusiveShelf);
    const shelves = new Set<string>([exclusiveShelf]);
    for (const s of (row[COLS.shelves] ?? '').split(',')) {
      const name = toShelf(s);
      if (name) shelves.add(name);
    }
    for (const s of shelves) shelfCount.set(s, (shelfCount.get(s) ?? 0) + 1);

    const book: Book = { id, title, author, rating, exclusiveShelf, shelves: [...shelves] };
    if (isbn13) book.isbn13 = isbn13;
    if (isbn10 && isbn10.length === 10) book.isbn10 = isbn10;
    if (dateRead) book.dateRead = dateRead;
    books.push(book);
  }
  if (!books.length) return { ok: false, error: { kind: 'empty' } };

  const shelves = [...shelfCount]
    .map(([name, count]) => ({ name, count, exclusive: exclusiveNames.has(name) }))
    .sort((a, b) => Number(b.exclusive) - Number(a.exclusive) || b.count - a.count || a.name.localeCompare(b.name));
  return { ok: true, value: { books, shelves, skipped, spreadsheetEdited, duplicates } };
}

/** Shelves that count by default: only "read". Everything else is the reader's choice. */
export const DEFAULT_SHELVES = ['read'];

/** Keep books whose exclusive shelf is one of the chosen ones. */
export function chooseShelves(books: readonly Book[], chosen: readonly string[]): Book[] {
  const set = new Set(chosen);
  return books.filter((b) => set.has(b.exclusiveShelf));
}
