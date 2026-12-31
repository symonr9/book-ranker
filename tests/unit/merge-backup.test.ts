import { describe, expect, it } from 'vitest';
import type { Entry } from '../../src/core/types';
import { mergeImport } from '../../src/core/rank/merge';
import { replay } from '../../src/core/rank/replay';
import { makeBackup, readBackup } from '../../src/core/backup';
import { surprises } from '../../src/core/rank/insights';
import { wrapText } from '../../src/share/picture';
import { makeBooks } from '../helpers';

describe('re-import', () => {
  it('keeps the ranking, matches an edition switch, adds new books, marks missing ones', () => {
    const old = makeBooks(4);
    old[1]!.isbn13 = '9780141439518';
    const log: Entry[] = [
      { t: 'place', id: 'b0', at: 0 },
      { t: 'place', id: 'b1', at: 0 },
      { t: 'place', id: 'b2', at: 2 },
    ];
    const fresh = [
      { ...old[0]!, rating: 5 as const },
      { ...old[1]!, id: 'new-edition' },
      { ...old[2]!, id: 'other', title: 'Entirely different', isbn13: undefined },
      { ...old[3]! },
      { ...old[0]!, id: 'brand-new', title: 'Brand new' },
    ];
    const m = mergeImport(old, fresh, log);
    expect(m.rematched).toBe(1);
    expect(m.missing).toBe(1); // b2 vanished with no match
    expect(m.added).toBe(2); // "other" and "brand-new"
    const r = replay(m.books, m.log);
    expect(r.ranked).toEqual(['new-edition', 'b0', 'b2']);
    expect(r.queue).toContain('brand-new');
    expect(m.books.find((b) => b.id === 'b2')?.missing).toBe(true);
  });
});

describe('backup files', () => {
  it('round-trips', () => {
    const b = makeBackup(makeBooks(3), [{ t: 'place', id: 'b0', at: 0 }]);
    const r = readBackup(JSON.stringify(b));
    expect(r.ok && r.value.books).toHaveLength(3);
  });
  it('refuses damaged, crafted or foreign files', () => {
    expect(readBackup('not json').ok).toBe(false);
    expect(readBackup('{"app":"other"}').ok).toBe(false);
    const evil = makeBackup(makeBooks(1), []);
    (evil.books[0] as unknown as Record<string, unknown>).id = '<img src=x onerror=alert(1)>';
    expect(readBackup(JSON.stringify(evil)).ok).toBe(false);
    expect(readBackup('{"__proto__":{"polluted":1},"app":"book-ranker"}').ok).toBe(false);
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
    const dup = makeBackup([...makeBooks(1), ...makeBooks(1)], []);
    expect(readBackup(JSON.stringify(dup)).ok).toBe(false);
  });
});

describe('surprises', () => {
  it('finds books ranked far from their stars', () => {
    const books = makeBooks(20, (i) => (i < 10 ? 5 : 2));
    const byId = new Map(books.map((b) => [b.id, b]));
    // b19 (2 stars) ranked first; b0 (5 stars) ranked last.
    const ranked = ['b19', ...books.slice(1, 19).map((b) => b.id), 'b0'];
    const s = surprises(ranked, byId);
    expect(s.higher[0]?.id).toBe('b19');
    expect(s.lower[0]?.id).toBe('b0');
  });
});

describe('share picture text', () => {
  const measure = (s: string) => s.length * 10;
  it('wraps on spaces and cuts with an ellipsis', () => {
    expect(wrapText(measure, 'one two three four five six', 100, 2)).toEqual(['one two', 'three fou…']);
  });
  it('wraps scripts without spaces by character', () => {
    expect(wrapText(measure, '進撃の巨人第一巻', 40, 3)).toEqual(['進撃の巨', '人第一巻']);
  });
});
