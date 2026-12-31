/**
 * Head-to-head search: where does a new book go among the books already ranked?
 *
 * The search keeps a half-open range [lo, hi) of possible positions in the visible list V
 * (the ranked books that pass the current filter). Every comparison narrows it:
 * the new book beats V[i]  -> it goes above i -> hi = min(hi, i)
 * the new book loses to V[i] -> it goes below i -> lo = max(lo, i + 1)
 * When lo >= hi, the position is known. Facts are stored against book ids, not positions, so they
 * stay true when the filter changes or other books are placed in between.
 */

export interface Bounds {
  lo: number;
  hi: number;
}

/** Bounds implied by the facts we have about the pending book, against the visible list. */
export function boundsFrom(
  visible: readonly string[],
  facts: ReadonlyArray<[string, boolean]>,
  index: ReadonlyMap<string, number> = new Map(visible.map((id, i) => [id, i])),
): Bounds {
  let lo = 0;
  let hi = visible.length;
  // Facts apply in the order they were given. If the reader contradicts an earlier answer,
  // the newer answer wins instead of leaving an empty range.
  for (const [other, won] of facts) {
    const i = index.get(other);
    if (i === undefined) continue;
    if (won) {
      hi = Math.min(hi, i);
      if (lo > hi) lo = hi;
    } else {
      lo = Math.max(lo, i + 1);
      if (hi < lo) hi = lo;
    }
  }
  return { lo, hi };
}

/**
 * Which book to compare with next, as an index into the visible list.
 *
 * Plain binary search would take the middle of [lo, hi). Star ratings let us do better: a 4-star
 * book most likely belongs among the other 4-star books, so we search that band first and then
 * check one neighbour on each side of it. If the reader's rankings follow their stars, a book is
 * placed in about log2(band size) + 1 picks instead of log2(all books). If they don't, the search
 * falls back to plain binary search, so the answer is always exact.
 *
 * `ratings[i]` is the star rating of visible[i]; `rating` is the new book's (0 = no prior).
 */
export function pivot(ratings: readonly number[], rating: number, b: Bounds): number {
  const { lo, hi } = b;
  if (hi - lo <= 1) return lo;
  const mid = (lo + hi) >> 1;
  if (!rating) return mid;

  // Band of books with the same rating. Assumes the list is roughly ordered by stars; if it
  // isn't, the band is just a smart first guess and correctness doesn't depend on it.
  let start = -1;
  let end = -1;
  for (let i = 0; i < ratings.length; i++) {
    if (ratings[i] === rating) {
      if (start < 0) start = i;
      end = i + 1;
    }
  }
  if (start < 0) {
    // No book has this rating yet: aim at the spot between higher and lower ratings.
    let p = ratings.findIndex((r) => r > 0 && r < rating);
    if (p < 0) p = ratings.length;
    start = end = p;
  }

  const a = Math.max(lo, start);
  const z = Math.min(hi, end);
  if (a < z) return (a + z) >> 1; // still inside the band
  if (lo >= end && lo === end && lo < hi) return lo; // just lost to the band's last book: check the next one down
  if (hi <= start && hi === start && hi > lo) return hi - 1; // just beat the band's top book: check the next one up
  if (lo < start && start < hi) return Math.min(start, hi - 1); // empty band in range: test its edge
  return mid;
}

/**
 * Global index for a position k in the visible list, so the full ranking stays one order.
 * The book goes right above the visible book now at k, or right below the last visible book.
 */
export function globalIndex(ranked: readonly string[], visible: readonly string[], k: number): number {
  if (k < visible.length) return ranked.indexOf(visible[k] as string);
  const last = visible[visible.length - 1];
  return last === undefined ? ranked.length : ranked.indexOf(last) + 1;
}

/** Rough number of picks left for this book, for the progress line. */
export function picksLeft(b: Bounds): number {
  return Math.ceil(Math.log2(b.hi - b.lo + 1));
}
