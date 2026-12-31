// Fails the build when the shipped JavaScript grows past the budget in the spec (100 KB gzipped).
import { readdirSync, readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';

const BUDGET = 100 * 1024;
const dir = new URL('../dist/assets/', import.meta.url);
const js = readdirSync(dir).filter((f) => f.endsWith('.js'));
const total = js.reduce((n, f) => n + gzipSync(readFileSync(new URL(f, dir))).length, 0);
console.log(`JavaScript: ${(total / 1024).toFixed(1)} KB gzipped (budget ${BUDGET / 1024} KB)`);
if (total > BUDGET) process.exit(1);

// The app is served under a path (symonr.com/book-ranker/) as well as at a site root, so every
// URL the page and its manifest use must be relative. A root-absolute one would load from the
// wrong site under the path.
const dist = new URL('../dist/', import.meta.url);
const html = readFileSync(new URL('index.html', dist), 'utf8');
const manifest = readFileSync(new URL('manifest.webmanifest', dist), 'utf8');
const css = readdirSync(dir).filter((f) => f.endsWith('.css')).map((f) => readFileSync(new URL(f, dir), 'utf8')).join('\n');
const absolute = [
  ...html.matchAll(/(?:href|src)="(\/[^"]*)"/g),
  ...manifest.matchAll(/"(?:src|start_url|scope|id)":\s*"(\/[^"]*)"/g),
  ...css.matchAll(/url\((\/[^)]*)\)/g),
].map((m) => m[1]);
if (absolute.length) {
  console.error(`Root-absolute URLs would break under /book-ranker/: ${absolute.join(', ')}`);
  process.exit(1);
}
console.log('URLs: all relative, so the app works under a path.');
