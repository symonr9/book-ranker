import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import type { Entry, TopN } from '../../src/core/types';
import { replay, undo } from '../../src/core/rank/replay';
import { answer, tie, view } from '../../src/core/rank/session';
import { makeBooks } from '../helpers';

/** Rank a whole library by answering every head-to-head question from a fixed true order. */
function rankWith(n: number, ratings: number[], trueOrder: number[], topN: TopN = 0) {
  const books = makeBooks(n, (i) => ratings[i] as 0);
  const byId = new Map(books.map((b) => [b.id, b]));
  const pos = new Map(trueOrder.map((bookIndex, rank) => [`b${bookIndex}`, rank]));
  let log: Entry[] = [];
  let picks = 0;
  for (let guard = 0; guard < 100_000; guard++) {
    const r = replay(books, log);
    const v = view(byId, r, {}, topN);
    const t = v.turn;
    if (!t) return { books, log, r, picks, v };
    if (t.vs < 0) {
      log = [...log, { t: 'place', id: t.id, at: 0 }];
      continue;
    }
    const other = v.visible[t.vs]!;
    picks++;
    const winner = pos.get(t.id)! < pos.get(other)! ? 'new' : 'old';
    log = [...log, ...answer(r, v, topN, winner)];
  }
  throw new Error('did not finish');
}

const library = fc
  .integer({ min: 0, max: 40 })
  .chain((n) =>
    fc.record({
      n: fc.constant(n),
      ratings: fc.array(fc.integer({ min: 0, max: 5 }), { minLength: n, maxLength: n }),
      order: fc.shuffledSubarray([...Array(n).keys()], { minLength: n, maxLength: n }),
    }),
  );

describe('ranking', () => {
  it('answers from a fixed order give exactly that order, whatever the star ratings', () => {
    fc.assert(
      fc.property(library, ({ n, ratings, order }) => {
        const { r } = rankWith(n, ratings, order);
        expect(r.ranked).toEqual(order.map((i) => `b${i}`));
        expect(r.queue).toEqual([]);
      }),
      { numRuns: 300 },
    );
  });

  it('every book is in exactly one of ranked, queue or out, for any log', () => {
    const entry = (ids: string[]) =>
      fc.oneof(
        fc.record({ t: fc.constant('cmp' as const), a: fc.constantFrom(...ids), b: fc.constantFrom(...ids), w: fc.constantFrom('a' as const, 'b' as const) }),
        fc.record({ t: fc.constant('place' as const), id: fc.constantFrom(...ids), at: fc.integer({ min: -5, max: 50 }) }),
        fc.record({ t: fc.constant('later' as const), id: fc.constantFrom(...ids) }),
        fc.record({ t: fc.constant('out' as const), id: fc.constantFrom(...ids) }),
        fc.record({ t: fc.constant('back' as const), id: fc.constantFrom(...ids) }),
      );
    const books = makeBooks(12);
    const ids = [...books.map((b) => b.id), 'unknown'];
    fc.assert(
      fc.property(fc.array(entry(ids), { maxLength: 80 }), (log) => {
        const r = replay(books, log as Entry[]);
        const all = [...r.ranked, ...r.queue, ...r.out].sort();
        expect(all).toEqual(books.map((b) => b.id).sort());
      }),
      { numRuns: 300 },
    );
  });

  it('undo returns exactly the state before the last action', () => {
    fc.assert(
      fc.property(library, fc.nat(), ({ n, ratings, order }, cut) => {
        const { books, log } = rankWith(n, ratings, order);
        if (!log.length) return;
        // Pick a point in the log that ends an action (not between a cmp and its auto place).
        let k = (cut % log.length) + 1;
        if (log[k]?.t === 'place' && (log[k] as { auto?: boolean }).auto) k++;
        const prefix = log.slice(0, k);
        const before = undo(prefix);
        const last = prefix[prefix.length - 1]!;
        const expected = last.t === 'place' && last.auto ? prefix.slice(0, -2) : prefix.slice(0, -1);
        expect(replay(books, before)).toEqual(replay(books, expected));
      }),
      { numRuns: 200 },
    );
  });

  it('top 10 mode finds the true top 10 and skips the rest', () => {
    fc.assert(
      fc.property(library, ({ n, ratings, order }) => {
        const { r, v } = rankWith(n, ratings, order, 10);
        expect(r.ranked.slice(0, 10)).toEqual(order.slice(0, 10).map((i) => `b${i}`));
        expect(v.queue).toEqual([]);
      }),
      { numRuns: 200 },
    );
  });

  it("can't decide always places the book", () => {
    const books = makeBooks(5);
    const byId = new Map(books.map((b) => [b.id, b]));
    let log: Entry[] = [{ t: 'place', id: 'b0', at: 0 }];
    for (let i = 0; i < 4; i++) {
      const r = replay(books, log);
      log = [...log, ...tie(r, view(byId, r, {}, 0))];
    }
    expect(replay(books, log).ranked).toHaveLength(5);
  });
});

describe('star ratings narrow the search', () => {
  it('needs fewer picks than plain binary search when the order follows the stars', () => {
    const n = 300;
    const ratings = Array.from({ length: n }, (_, i) => 5 - Math.floor((i * 5) / n)); // sorted by stars
    const order = [...Array(n).keys()];
    // Same true order, with and without stars.
    const withStars = rankWith(n, ratings, order).picks;
    const without = rankWith(n, Array(n).fill(0), order).picks;
    expect(withStars).toBeLessThan(without);
  });
});
