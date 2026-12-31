import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { chooseShelves, parseGoodreads } from '../../src/core/import/goodreads';
import { cleanIsbn } from '../../src/core/import/isbn';
import { cleanText, hashId, normalizeKey, shortTitle } from '../../src/core/import/normalize';

const sample = readFileSync(new URL('../fixtures/goodreads-sample.csv', import.meta.url), 'utf8');

describe('Goodreads import', () => {
  const r = parseGoodreads(sample);
  if (!r.ok) throw new Error('sample should parse');
  const books = r.value.books;
  const byTitle = (t: string) => books.find((b) => b.title.startsWith(t))!;

  it('reads books, strips the BOM, keeps one copy of a duplicate id', () => {
    expect(books.map((b) => b.title)).toEqual([
      'Pride and Prejudice',
      'Frankenstein',
      'Dracula',
      'Moby-Dick',
      'The Raven <script>alert(1)</script>',
    ]);
    expect(r.value.duplicates).toBe(1);
  });

  it('unwraps Goodreads ISBNs and drops invalid ones', () => {
    expect(byTitle('Pride').isbn13).toBe('9780141439518');
    expect(byTitle('Pride').isbn10).toBe('0141439513');
    expect(byTitle('Frankenstein').isbn13).toBeUndefined();
  });

  it('notices a file that a spreadsheet re-saved', () => {
    expect(byTitle('Dracula').isbn13).toBeUndefined();
    expect(r.value.spreadsheetEdited).toBe(true);
  });

  it('never keeps reviews or private notes', () => {
    expect(JSON.stringify(books)).not.toMatch(/SECRET|truly|Second line/);
  });

  it('keeps shelves, exclusive shelf, rating and date', () => {
    const p = byTitle('Pride');
    expect(p).toMatchObject({ id: '1001', rating: 5, exclusiveShelf: 'read', dateRead: '2024-03-05' });
    expect(p.shelves).toEqual(['read', 'classics', 'romance']);
    expect(byTitle('Dracula').exclusiveShelf).toBe('currently-reading');
  });

  it('gives books without an id a stable hash id', () => {
    const raven = byTitle('The Raven');
    expect(raven.id).toBe(hashId(raven.title, raven.author));
    expect(raven.id).toMatch(/^h:[0-9a-z]+$/);
  });

  it('counts only the read shelf by default', () => {
    expect(chooseShelves(books, ['read']).map((b) => b.id)).toEqual(['1001', '1002', byTitle('The Raven').id]);
    expect(r.value.shelves.find((s) => s.name === 'did-not-finish')).toMatchObject({ count: 1, exclusive: true });
  });

  it('refuses files that are not Goodreads exports, empty, or too large', () => {
    expect(parseGoodreads('a,b\n1,2')).toMatchObject({ ok: false, error: { kind: 'not-goodreads' } });
    expect(parseGoodreads('Title,Author\n')).toMatchObject({ ok: false, error: { kind: 'empty' } });
    expect(parseGoodreads('x'.repeat(21 * 1024 * 1024))).toMatchObject({ ok: false, error: { kind: 'too-big' } });
  });

  it('refuses more than 20,000 rows', () => {
    const big = 'Title,Author\n' + 'A,B\n'.repeat(20_001);
    expect(parseGoodreads(big)).toMatchObject({ ok: false, error: { kind: 'too-many-rows' } });
  });
});

describe('text helpers', () => {
  it('validates ISBN checksums', () => {
    expect(cleanIsbn('="9780141439518"')).toBe('9780141439518');
    expect(cleanIsbn('9780141439519')).toBeUndefined();
    expect(cleanIsbn('080442957X')).toBe('080442957X');
  });
  it('normalizes titles for matching', () => {
    expect(normalizeKey('The Hound of the Baskervilles: A Novel (Sherlock Holmes, #5)', 'Arthur Conan  Doyle')).toBe(
      normalizeKey('the hound of the baskervilles a novel', 'arthur conan doyle'),
    );
    expect(shortTitle('Through the Looking-Glass (Alice, #2)')).toBe('Through the Looking-Glass');
  });
  it('removes control and direction-override characters', () => {
    expect(cleanText('a\u202Eb\u0007c')).toBe('a b c');
  });
});
