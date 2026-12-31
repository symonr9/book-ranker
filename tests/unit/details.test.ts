import { describe, expect, it } from 'vitest';
import { averageScore, carryDetails, setNote, setScore } from '../../src/core/details';
import { makeBackup, readBackup } from '../../src/core/backup';
import { mergeImport } from '../../src/core/rank/merge';
import { backupDue, WEEK } from '../../src/core/reminder';
import { memoryStore, migrate } from '../../src/store/db';
import { makeBooks } from '../helpers';

describe('notes and ratings', () => {
  it('sets, clears and averages scores', () => {
    let d = setScore(new Map(), 'b1', 'writing', 4);
    d = setScore(d, 'b1', 'pacing', 3);
    expect(averageScore(d.get('b1'))).toBe(3.5);
    d = setScore(d, 'b1', 'writing', 0);
    d = setScore(d, 'b1', 'pacing', 0);
    expect(d.has('b1')).toBe(false); // nothing left, so the entry goes
    expect(averageScore(undefined)).toBeUndefined();
  });

  it('keeps line breaks in notes but strips control and bidi characters', () => {
    const d = setNote(new Map(), 'b1', '  Loved it.\r\n\n\n\nThe ending\u202e!  ');
    expect(d.get('b1')?.note).toBe('Loved it.\n\nThe ending !');
    expect(setNote(d, 'b1', '   ').has('b1')).toBe(false);
  });

  it('follows a rematched book and drops details of books that are gone', () => {
    const d = new Map([
      ['old', { note: 'a' }],
      ['gone', { note: 'b' }],
      ['same', { scores: { impact: 5 as const } }],
    ]);
    const next = carryDetails(d, new Map([['old', 'new']]), new Set(['new', 'same']));
    expect([...next.keys()].sort()).toEqual(['new', 'same']);
  });

  it('merge reports the id changes so notes follow an edition switch', () => {
    const [a] = makeBooks(1);
    const moved = { ...a!, id: 'other-edition' };
    const m = mergeImport([a!], [moved], [{ t: 'place', id: a!.id, at: 0 }]);
    expect(m.idMap.get(a!.id)).toBe('other-edition');
  });
});

describe('backups with notes', () => {
  it('round-trips details and still reads version 1 files', () => {
    const books = makeBooks(2);
    const details = new Map([[books[0]!.id, { note: 'Line one\nLine two', scores: { story: 5 as const } }]]);
    const r = readBackup(JSON.stringify(makeBackup(books, [], details)));
    expect(r.ok && r.value.details.get(books[0]!.id)).toEqual({ note: 'Line one\nLine two', scores: { story: 5 } });
    const v1 = { app: 'book-ranker', version: 1, books, log: [] };
    const r1 = readBackup(JSON.stringify(v1));
    expect(r1.ok && r1.value.details.size).toBe(0);
  });

  it('drops details for unknown books and rejects bad scores', () => {
    const books = makeBooks(1);
    const file = { app: 'book-ranker', version: 2, books, log: [], details: [{ id: '__proto__', note: 'x' }, { id: 'nope', note: 'y' }] };
    const r = readBackup(JSON.stringify(file));
    expect(r.ok && r.value.details.size).toBe(0);
    expect(({} as Record<string, unknown>).note).toBeUndefined();
    const bad = { ...file, details: [{ id: books[0]!.id, scores: { writing: 9 } }] };
    expect(readBackup(JSON.stringify(bad)).ok).toBe(false);
  });
});

describe('saved format', () => {
  it('migrates schema 1 to 2 with empty details', async () => {
    const m = migrate({ schema: 1, source: 'import', books: makeBooks(1), log: [], coversOn: true });
    expect(m?.schema).toBe(2);
    expect(m?.details.size).toBe(0);
    expect(m?.backup).toEqual({});
    const store = memoryStore({ schema: 1, source: 'demo', books: [], log: [], coversOn: null });
    expect((await store.load())?.schema).toBe(2);
  });
});

describe('backup reminder', () => {
  const now = 10 * WEEK;
  it('waits a week after the import or the last backup, and only after changes', () => {
    expect(backupDue({ since: now - WEEK, dirty: true }, true, now)).toBe(true);
    expect(backupDue({ since: now - WEEK + 1, dirty: true }, true, now)).toBe(false);
    expect(backupDue({ since: 0, last: now - 2 * WEEK, dirty: false }, true, now)).toBe(false);
    expect(backupDue({ since: 0, last: now - 2 * WEEK, dirty: true }, true, now)).toBe(true);
    expect(backupDue({ since: 0, snoozed: now - 1000, dirty: true }, true, now)).toBe(false);
    expect(backupDue({ since: 0, dirty: true }, false, now)).toBe(false); // the demo never nags
  });
});
