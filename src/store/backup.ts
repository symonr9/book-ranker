import * as v from 'valibot';
import type { Book, Entry } from '../types';
import { cleanText } from '../import/normalize';

/**
 * A backup file is untrusted input, exactly like an import: someone may hand-edit it or send a
 * crafted one. Everything is validated, strings are length-limited, and the result is plain data
 * built from scratch (no prototype tricks survive JSON.parse + this schema).
 */
const Id = v.pipe(v.string(), v.minLength(1), v.maxLength(40), v.regex(/^[\w:.-]+$/));
const Text = (max: number) => v.pipe(v.string(), v.maxLength(max), v.transform((s) => cleanText(s, max)));

const BookSchema = v.object({
  id: Id,
  title: v.pipe(Text(300), v.minLength(1)),
  author: Text(200),
  isbn13: v.optional(v.pipe(v.string(), v.regex(/^\d{13}$/))),
  isbn10: v.optional(v.pipe(v.string(), v.regex(/^\d{9}[\dX]$/))),
  rating: v.picklist([0, 1, 2, 3, 4, 5]),
  exclusiveShelf: Text(60),
  shelves: v.pipe(v.array(Text(60)), v.maxLength(200)),
  dateRead: v.optional(v.pipe(v.string(), v.regex(/^\d{4}-\d{2}-\d{2}$/))),
  missing: v.optional(v.boolean()),
});

const EntrySchema = v.variant('t', [
  v.object({ t: v.literal('cmp'), a: Id, b: Id, w: v.picklist(['a', 'b']) }),
  v.object({ t: v.literal('place'), id: Id, at: v.pipe(v.number(), v.integer(), v.minValue(0)), auto: v.optional(v.literal(true)) }),
  v.object({ t: v.literal('later'), id: Id }),
  v.object({ t: v.literal('out'), id: Id }),
  v.object({ t: v.literal('back'), id: Id }),
]);

export const BackupSchema = v.object({
  app: v.literal('book-ranker'),
  version: v.literal(1),
  exportedAt: v.optional(Text(40)),
  books: v.pipe(v.array(BookSchema), v.maxLength(20_000)),
  log: v.pipe(v.array(EntrySchema), v.maxLength(500_000)),
});

export interface Backup {
  app: 'book-ranker';
  version: 1;
  exportedAt?: string;
  books: Book[];
  log: Entry[];
}

export function makeBackup(books: Book[], log: Entry[], now = new Date()): Backup {
  return { app: 'book-ranker', version: 1, exportedAt: now.toISOString(), books, log };
}

export function readBackup(text: string): { ok: true; value: Backup } | { ok: false; message: string } {
  if (text.length > 50 * 1024 * 1024) return { ok: false, message: 'That backup file is too large.' };
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, message: "That file isn't a Book Ranker backup." };
  }
  const r = v.safeParse(BackupSchema, raw);
  if (!r.success) return { ok: false, message: "That backup file is damaged or from another app, so nothing was changed." };
  // A real log has a few placements per book; far more would only make replay slow on every load.
  const moves = r.output.log.reduce((n, e) => n + (e.t === 'cmp' ? 0 : 1), 0);
  if (moves > r.output.books.length * 20 + 1000) return { ok: false, message: "That backup file doesn't look right, so nothing was changed." };
  const ids = new Set<string>();
  for (const b of r.output.books) {
    if (ids.has(b.id)) return { ok: false, message: 'That backup file lists a book twice, so nothing was changed.' };
    ids.add(b.id);
  }
  return { ok: true, value: r.output as Backup };
}
