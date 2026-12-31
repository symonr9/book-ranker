import type { Book, Entry, Filter, TopN } from '../types';
import type { Ranking } from './replay';
import { bookYear } from '../years';
import { boundsFrom, globalIndex, pivot, type Bounds } from './search';

export function matches(book: Book | undefined, f: Filter): boolean {
  if (!book) return false;
  if (f.shelf && !book.shelves.includes(f.shelf)) return false;
  if (f.rating !== undefined && book.rating !== f.rating) return false;
  if (f.year !== undefined && bookYear(book) !== f.year) return false;
  return true;
}

/**
 * With a top N goal, positions past N don't matter. Bounds are worked out against the whole
 * visible list (so a loss to a book now at #30 still counts) and then capped at N.
 */
function clip(b: Bounds, topN: TopN): Bounds {
  if (!topN || b.hi <= topN) return b;
  return { lo: Math.min(b.lo, topN), hi: topN };
}

export interface Turn {
  /** The book being placed. */
  id: string;
  bounds: Bounds;
  /** Index in the visible list of the book to compare with, or -1 when there's no one to compare with. */
  vs: number;
  /** Earlier answers already fix its place (at visible index bounds.lo); it only needs placing. */
  settled: boolean;
}

/**
 * Everything the ranking screen needs, worked out from the log.
 * With a top N goal, the search only looks at the first N visible books; a book that loses to
 * the book at #N is "below the top N" and skipped until the goal is turned off.
 */
export interface View {
  visible: string[];
  queue: string[];
  below: string[];
  turn: Turn | null;
}

export function view(byId: ReadonlyMap<string, Book>, r: Ranking, f: Filter, topN: TopN): View {
  const visible = r.ranked.filter((id) => matches(byId.get(id), f));
  const pool = topN ? visible.slice(0, topN) : visible;
  const index = new Map(visible.map((id, i) => [id, i]));
  const full = topN > 0 && pool.length >= topN;
  const queue: string[] = [];
  const below: string[] = [];
  let turn: Turn | null = null;
  for (const id of r.queue) {
    if (!matches(byId.get(id), f)) continue;
    const facts = r.facts.get(id);
    // Books with no answers yet can go anywhere; only work out bounds when they matter.
    const bounds = clip(facts?.length ? boundsFrom(visible, facts, index) : { lo: 0, hi: visible.length }, topN);
    if (full && bounds.lo >= topN) {
      below.push(id);
      continue;
    }
    queue.push(id);
    if (!turn) {
      let vs = -1;
      const settled = pool.length > 0 && bounds.lo >= bounds.hi;
      if (settled) {
        // Placed by earlier answers (after a goal or filter change, say): nothing left to ask.
      } else if (full && bounds.hi === topN) {
        // Top N goal: first ask whether it beats the book at #N. Most books don't, and leave after one pick.
        vs = topN - 1;
      } else if (pool.length) {
        const ratings = pool.map((x) => byId.get(x)?.rating ?? 0);
        vs = pivot(ratings, byId.get(id)?.rating ?? 0, bounds);
      }
      turn = { id, bounds, vs, settled };
    }
  }
  return { visible, queue, below, turn };
}

/**
 * The entries one head-to-head answer adds. If the answer settles the book's place, the
 * placement is added too, marked automatic so a single Undo takes both back.
 */
export function answer(r: Ranking, v: View, topN: TopN, winner: 'new' | 'old'): Entry[] {
  const t = v.turn;
  if (!t || t.vs < 0) return [];
  const other = v.visible[t.vs];
  if (!other) return [];
  const cmp: Entry = { t: 'cmp', a: t.id, b: other, w: winner === 'new' ? 'a' : 'b' };
  const facts = [...(r.facts.get(t.id) ?? []), [other, winner === 'new'] as [string, boolean]];
  const b = clip(boundsFrom(v.visible, facts), topN);
  if (b.lo < b.hi) return [cmp];
  if (topN && v.visible.length >= topN && b.lo >= topN) return [cmp]; // below the top N: no placement
  return [cmp, { t: 'place', id: t.id, at: globalIndex(r.ranked, v.visible, b.lo), auto: true }];
}

/** "Can't decide": place the book right next to the book it was being compared with. */
export function tie(r: Ranking, v: View): Entry[] {
  const t = v.turn;
  if (!t || t.vs < 0) return [];
  const k = Math.min(Math.max(t.vs, t.bounds.lo), t.bounds.hi);
  return [{ t: 'place', id: t.id, at: globalIndex(r.ranked, v.visible, k) }];
}

/**
 * Where a book goes in the full list when the filtered list is still empty: above the first ranked
 * book with a lower star rating, so ranking inside a filter doesn't push its books to the bottom.
 */
export function emptyFilterIndex(byId: ReadonlyMap<string, Book>, r: Ranking, id: string): number {
  const rating = byId.get(id)?.rating ?? 0;
  if (!rating) return r.ranked.length;
  const i = r.ranked.findIndex((x) => {
    const s = byId.get(x)?.rating ?? 0;
    return s > 0 && s < rating;
  });
  return i < 0 ? r.ranked.length : i;
}

/** Put a book at visible position k (pick-a-spot mode, a settled book, or moving a ranked book). */
export function placeAt(byId: ReadonlyMap<string, Book>, r: Ranking, v: View, id: string, k: number): Entry[] {
  if (!v.visible.length) return [{ t: 'place', id, at: emptyFilterIndex(byId, r, id) }];
  let at = globalIndex(r.ranked, v.visible, k);
  const from = r.ranked.indexOf(id);
  if (from >= 0 && from < at) at -= 1; // moving down: the book's own slot closes up first
  return [{ t: 'place', id, at }];
}
