import type { Book, Entry } from '../types';

export interface Surprise {
  id: string;
  /** 1-based rank in the reader's own list. */
  rank: number;
  /** 1-based rank the stars alone would give (ties share their average). */
  starRank: number;
}

/**
 * Books the reader ranked far from where their star rating would put them.
 * Only rated, ranked books count. A book is a surprise when it moved at least a fifth of the
 * list (and at least 3 places) away from its stars' position. Returns the biggest moves first.
 */
export function surprises(
  ranked: readonly string[],
  byId: ReadonlyMap<string, Book>,
  limit = 5,
): { higher: Surprise[]; lower: Surprise[] } {
  const rated = ranked.filter((id) => (byId.get(id)?.rating ?? 0) > 0);
  const n = rated.length;
  if (n < 5) return { higher: [], lower: [] };

  // Average position for each star value, as if the list were sorted by stars.
  const counts = new Map<number, number>();
  for (const id of rated) {
    const r = byId.get(id)!.rating;
    counts.set(r, (counts.get(r) ?? 0) + 1);
  }
  const starRankOf = new Map<number, number>();
  let before = 0;
  for (const r of [5, 4, 3, 2, 1]) {
    const c = counts.get(r) ?? 0;
    if (c) starRankOf.set(r, before + (c + 1) / 2);
    before += c;
  }

  const threshold = Math.max(3, Math.round(n / 5));
  const all = rated.map((id, i) => ({ id, rank: i + 1, starRank: starRankOf.get(byId.get(id)!.rating)! }));
  const higher = all
    .filter((s) => s.starRank - s.rank >= threshold)
    .sort((a, b) => b.starRank - b.rank - (a.starRank - a.rank))
    .slice(0, limit);
  const lower = all
    .filter((s) => s.rank - s.starRank >= threshold)
    .sort((a, b) => b.rank - b.starRank - (a.rank - a.starRank))
    .slice(0, limit);
  return { higher, lower };
}

/** Number of head-to-head picks in a log, for the README chart and the progress line. */
export function pickCount(log: readonly Entry[]): number {
  return log.reduce((n, e) => n + (e.t === 'cmp' ? 1 : 0), 0);
}
