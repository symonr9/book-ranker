import { describe, expect, it } from 'vitest';
import type { Entry } from '../../src/core/types';
import { replay } from '../../src/core/rank/replay';
import { answer, placeAt, tie, view } from '../../src/core/rank/session';
import { mergeImport } from '../../src/core/rank/merge';
import { readBackup, makeBackup } from '../../src/core/backup';
import { makeBooks } from '../helpers';

const placeAll = (ids: string[]): Entry[] => ids.map((id, at) => ({ t: 'place', id, at }));

describe('session edge cases (from code review)', () => {
  it('a book already placed by earlier answers is offered at its spot, not at #1', () => {
    const books = makeBooks(11);
    const byId = new Map(books.map((b) => [b.id, b]));
    let log = placeAll(books.slice(0, 10).map((b) => b.id));
    let r = replay(books, log);
    let v = view(byId, r, {}, 10);
    expect(v.turn?.vs).toBe(9); // meets #10 first
    log = [...log, ...answer(r, v, 10, 'old')]; // loses: below the top 10
    r = replay(books, log);
    expect(view(byId, r, {}, 10).turn).toBeNull();
    v = view(byId, r, {}, 0); // goal switched to Rank everything
    expect(v.turn).toMatchObject({ id: 'b10', settled: true, vs: -1, bounds: { lo: 10, hi: 10 } });
    log = [...log, ...placeAt(byId, r, v, 'b10', v.turn!.bounds.lo)];
    expect(replay(books, log).ranked.indexOf('b10')).toBe(10);
  });

  it("can't decide places the book next to the one it was compared with", () => {
    const books = makeBooks(201);
    const byId = new Map(books.map((b) => [b.id, b]));
    let log = placeAll(books.slice(0, 200).map((b) => b.id));
    let r = replay(books, log);
    let v = view(byId, r, {}, 0);
    log = [...log, ...answer(r, v, 0, 'new')]; // beats #101
    r = replay(books, log);
    v = view(byId, r, {}, 0);
    const vs = v.turn!.vs;
    log = [...log, ...tie(r, v)];
    expect(replay(books, log).ranked.indexOf('b200')).toBe(vs);
  });

  it('the first book ranked inside a filter goes above lower-rated books, not to the bottom', () => {
    const books = makeBooks(4, (i) => (i < 3 ? 2 : 5));
    const byId = new Map(books.map((b) => [b.id, b]));
    const log = placeAll(['b0', 'b1', 'b2']);
    const r = replay(books, log);
    const v = view(byId, r, { rating: 5 }, 0);
    expect(v.visible).toEqual([]);
    expect(replay(books, [...log, ...placeAt(byId, r, v, 'b3', 0)]).ranked[0]).toBe('b3');
  });

  it('re-import drops unranked books that left the file, keeps ranked ones', () => {
    const old = makeBooks(3);
    const m = mergeImport(old, [old[0]!], [{ t: 'place', id: 'b1', at: 0 }]);
    expect(m.books.map((b) => b.id).sort()).toEqual(['b0', 'b1']);
    expect(m).toMatchObject({ missing: 1, dropped: 1 });
  });

  it('backup text is cleaned, and absurd logs are refused', () => {
    const b = makeBackup(makeBooks(1), []);
    b.books[0]!.title = 'Evil\u202Etitle';
    const r = readBackup(JSON.stringify(b));
    expect(r.ok && r.value.books[0]!.title).toBe('Evil title');
    const spam = makeBackup(makeBooks(1), Array.from({ length: 2000 }, () => ({ t: 'later' as const, id: 'b0' })));
    expect(readBackup(JSON.stringify(spam)).ok).toBe(false);
  });
});
