import { describe, expect, it } from 'vitest';
import { bookYear, shelfTags, yearsIn } from '../../src/core/years';
import { replay } from '../../src/core/rank/replay';
import { view } from '../../src/core/rank/session';
import { makeBooks } from '../helpers';

describe('year rankings', () => {
  const books = makeBooks(4);
  books[0]!.dateRead = '2026-03-01';
  books[1]!.shelves.push('2026'); // year kept as a shelf, no date
  books[2]!.dateRead = '2025-12-31';
  books[2]!.shelves.push('2026'); // the date wins over the shelf

  it('takes the year from Date Read, else from a year shelf', () => {
    expect(books.map(bookYear)).toEqual([2026, 2026, 2025, undefined]);
    expect(yearsIn(books)).toEqual([
      [2026, 2],
      [2025, 1],
    ]);
  });

  it("a year's ranking is the all-time order cut to that year's books", () => {
    const byId = new Map(books.map((b) => [b.id, b]));
    const r = replay(books, [
      { t: 'place', id: 'b2', at: 0 },
      { t: 'place', id: 'b1', at: 1 },
      { t: 'place', id: 'b3', at: 2 },
      { t: 'place', id: 'b0', at: 3 },
    ]);
    expect(view(byId, r, { year: 2026 }, 0).visible).toEqual(['b1', 'b0']);
    expect(view(byId, r, {}, 0).visible).toEqual(['b2', 'b1', 'b3', 'b0']);
  });

  it('shows every shelf but plain "read" as a tag', () => {
    expect(shelfTags(books[2]!)).toEqual(['even', '2026']);
  });
});
