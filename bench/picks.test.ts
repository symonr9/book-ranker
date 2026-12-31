// Counts head-to-head picks for different library sizes, for docs/ALGORITHM.md. Run: npm run bench:picks
import { writeFileSync } from 'node:fs';
import { it } from 'vitest';
import { applyEntry, createRanking } from '../src/core/rank/replay';
import { answer, view } from '../src/core/rank/session';
import { makeBooks } from '../tests/helpers';
import type { TopN } from '../src/core/types';

function run(n: number, noise: number, useStars: boolean, topN: TopN) {
  // true order 0..n-1; stars follow the order with some noise
  let seed = 7; const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31);
  const stars = Array.from({ length: n }, (_, i) => {
    const s = 5 - Math.floor((i * 5) / n) + (rnd() < noise ? (rnd() < 0.5 ? -1 : 1) : 0);
    return Math.max(1, Math.min(5, s));
  });
  const books = makeBooks(n, (i) => (useStars ? stars[i] : 0) as 0);
  // shuffle file order
  for (let i = books.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [books[i], books[j]] = [books[j]!, books[i]!]; }
  const byId = new Map(books.map((b) => [b.id, b]));
  const pos = (id: string) => Number(id.slice(1));
  const r = createRanking(books); const known = new Set(books.map((b) => b.id));
  let picks = 0;
  for (;;) {
    const v = view(byId, r, {}, topN); const t = v.turn; if (!t) break;
    if (t.vs < 0) { applyEntry(r, known, { t: 'place', id: t.id, at: 0 }); continue; }
    picks++;
    for (const e of answer(r, v, topN, pos(t.id) < pos(v.visible[t.vs]!) ? 'new' : 'old')) applyEntry(r, known, e);
  }
  return picks;
}
it('counts', () => {
  const rows = [];
  for (const n of [100, 500, 2000]) {
    rows.push({ n, plain: run(n, 0, false, 0), stars: run(n, 0.2, true, 0), top25: run(n, 0.2, true, 25), log2fact: Math.round(Array.from({length:n},(_, i)=>Math.log2(i+1)).reduce((a,b)=>a+b,0)) });
  }
  writeFileSync(new URL('../docs/pick-counts.json', import.meta.url), `${JSON.stringify(rows, null, 2)}\n`);
}, 600_000);
