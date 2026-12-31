import type { Book, Entry } from '../types';

/** The ranking as derived from a log. Everything here is computed; nothing is stored. */
export interface Ranking {
  /** Global order, best first. */
  ranked: string[];
  /** Books waiting to be placed, in the order they will come up. */
  queue: string[];
  /** Books left out of the ranking. */
  out: string[];
  /** Comparison facts for books not yet placed: [other book, did the pending book win]. */
  facts: Map<string, Array<[string, boolean]>>;
}

/**
 * The order books first come up in: higher star ratings first (so a "top 25" fills quickly),
 * then file order. Stable, so the same import always gives the same queue.
 */
export function initialQueue(books: readonly Book[]): string[] {
  return books
    .map((b, i) => [b, i] as const)
    .sort((x, y) => y[0].rating - x[0].rating || x[1] - y[1])
    .map(([b]) => b.id);
}

function remove(list: string[], id: string): boolean {
  const i = list.indexOf(id);
  if (i < 0) return false;
  list.splice(i, 1);
  return true;
}

/** A fresh ranking for a library: nothing placed, every book queued. */
export function createRanking(books: readonly Book[]): Ranking {
  return { ranked: [], queue: initialQueue(books), out: [], facts: new Map() };
}

/**
 * Apply one entry in place. Entries that refer to unknown books, or that make no sense in the
 * current state (placing a left-out book, say), are skipped, so an old or hand-edited log can never
 * corrupt the ranking: every known book ends up in exactly one of ranked, queue or out.
 */
export function applyEntry(r: Ranking, known: ReadonlySet<string>, e: Entry): void {
  const { ranked, queue, out, facts } = r;
  switch (e.t) {
    case 'cmp': {
      if (!known.has(e.a) || !known.has(e.b) || e.a === e.b) return;
      const list = facts.get(e.a) ?? [];
      list.push([e.b, e.w === 'a']);
      facts.set(e.a, list);
      return;
    }
    case 'place': {
      if (!known.has(e.id) || out.includes(e.id)) return;
      if (!remove(queue, e.id)) remove(ranked, e.id);
      const at = Math.max(0, Math.min(Math.trunc(e.at) || 0, ranked.length));
      ranked.splice(at, 0, e.id);
      return;
    }
    case 'later': {
      if (remove(queue, e.id)) queue.push(e.id);
      return;
    }
    case 'out': {
      if (!known.has(e.id) || out.includes(e.id)) return;
      if (!remove(queue, e.id)) remove(ranked, e.id);
      out.push(e.id);
      return;
    }
    case 'back': {
      if (remove(out, e.id)) queue.unshift(e.id);
      return;
    }
  }
}

/** Replay a whole log over a library. */
export function replay(books: readonly Book[], log: readonly Entry[]): Ranking {
  const known = new Set(books.map((b) => b.id));
  const r = createRanking(books);
  for (const e of log) applyEntry(r, known, e);
  return r;
}

/**
 * Undo the last user action. A pick that finished a book's search writes two entries (the
 * comparison and the automatic placement), so both go together.
 */
export function undo(log: readonly Entry[]): Entry[] {
  const next = log.slice(0, -1);
  const last = log[log.length - 1];
  if (last?.t === 'place' && last.auto) {
    const prev = next[next.length - 1];
    if (prev?.t === 'cmp' && prev.a === last.id) next.pop();
  }
  return next;
}
