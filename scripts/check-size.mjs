// Fails the build when the shipped JavaScript grows past the budget in the spec (100 KB gzipped).
import { readdirSync, readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';

const BUDGET = 100 * 1024;
const dir = new URL('../dist/assets/', import.meta.url);
const js = readdirSync(dir).filter((f) => f.endsWith('.js'));
const total = js.reduce((n, f) => n + gzipSync(readFileSync(new URL(f, dir))).length, 0);
console.log(`JavaScript: ${(total / 1024).toFixed(1)} KB gzipped (budget ${BUDGET / 1024} KB)`);
if (total > BUDGET) process.exit(1);
