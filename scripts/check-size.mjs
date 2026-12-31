// Fails the build when the shipped JavaScript grows past the budget in the spec (100 KB gzipped).
import { readdirSync, readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';

const BUDGET = 100 * 1024;
const dir = new URL('../dist/book-ranker/assets/', import.meta.url);
const js = readdirSync(dir).filter((f) => f.endsWith('.js'));
const total = js.reduce((n, f) => n + gzipSync(readFileSync(new URL(f, dir))).length, 0);
console.log(`JavaScript: ${(total / 1024).toFixed(1)} KB gzipped (budget ${BUDGET / 1024} KB)`);
if (total > BUDGET) process.exit(1);

// The app is served at /book-ranker/, with or without a trailing slash in the address, so every
// URL the page, its CSS and its manifest use must be under that folder or relative to the
// manifest. A URL at the site root would load from the wrong site on symonr.com.
const dist = new URL('../dist/book-ranker/', import.meta.url);
const html = readFileSync(new URL('index.html', dist), 'utf8');
const manifest = readFileSync(new URL('manifest.webmanifest', dist), 'utf8');
const css = readdirSync(dir).filter((f) => f.endsWith('.css')).map((f) => readFileSync(new URL(f, dir), 'utf8')).join('\n');
const urls = [
  ...[...html.matchAll(/(?:href|src)="([^"#][^"]*)"/g)].map((m) => ['page', m[1]]),
  ...[...css.matchAll(/url\(([^)]*)\)/g)].map((m) => ['css', m[1]]),
  ...[...manifest.matchAll(/"(?:src|start_url|scope|id)":\s*"([^"]*)"/g)].map((m) => ['manifest', m[1]]),
];
// Page and CSS: under /book-ranker/ (or data:). Manifest: relative, so it resolves under the folder.
const bad = urls.filter(([where, u]) =>
  u.startsWith('data:') || /^https?:/.test(u) ? false : where === 'manifest' ? u.startsWith('/') : !u.startsWith('/book-ranker/'),
);
if (bad.length) {
  console.error(`URLs outside /book-ranker/: ${bad.map(([w, u]) => `${w}: ${u}`).join(', ')}`);
  process.exit(1);
}
console.log('URLs: all under /book-ranker/.');
