import { CATEGORIES, NOTE_MAX, type Category, type Details, type DetailsMap, type Score } from './types';
import { cleanText } from './import/normalize';

const KEYS = new Set<string>(CATEGORIES.map((c) => c.key));

/** Drops empty fields; returns undefined when nothing is left, so the map stays small. */
function tidy(d: Details): Details | undefined {
  const out: Details = {};
  const note = d.note ? cleanText(d.note, NOTE_MAX, true) : '';
  if (note) out.note = note;
  const scores: Partial<Record<Category, Score>> = {};
  for (const [k, s] of Object.entries(d.scores ?? {})) {
    if (KEYS.has(k) && (s === 1 || s === 2 || s === 3 || s === 4 || s === 5)) scores[k as Category] = s;
  }
  if (Object.keys(scores).length) out.scores = scores;
  return out.note || out.scores ? out : undefined;
}

function put(map: DetailsMap, id: string, d: Details): Map<string, Details> {
  const next = new Map(map);
  const t = tidy(d);
  if (t) next.set(id, t);
  else next.delete(id);
  return next;
}

/** Set one category score, or clear it with 0. */
export function setScore(map: DetailsMap, id: string, cat: Category, score: Score | 0): Map<string, Details> {
  const cur = map.get(id) ?? {};
  const scores = { ...cur.scores };
  if (score) scores[cat] = score;
  else delete scores[cat];
  return put(map, id, { ...cur, scores });
}

export function setNote(map: DetailsMap, id: string, note: string): Map<string, Details> {
  return put(map, id, { ...map.get(id), note });
}

/** Mean of the categories the reader filled in, to one decimal, or undefined when none. */
export function averageScore(d: Details | undefined): number | undefined {
  const s = Object.values(d?.scores ?? {});
  if (!s.length) return undefined;
  return Math.round((s.reduce((a, b) => a + b, 0) / s.length) * 10) / 10;
}

/**
 * Carry details across a re-import: ids that changed (edition switches) follow their book, and
 * details of books no longer in the library are dropped. Untrusted input is tidied on the way.
 */
export function carryDetails(map: DetailsMap, idMap: ReadonlyMap<string, string>, keep: ReadonlySet<string>): Map<string, Details> {
  const next = new Map<string, Details>();
  for (const [id, d] of map) {
    const to = idMap.get(id) ?? id;
    const t = keep.has(to) ? tidy(d) : undefined;
    if (t) next.set(to, t);
  }
  return next;
}
