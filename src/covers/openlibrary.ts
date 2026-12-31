import type { Book } from '../types';
import type { CoverRecord, Store } from '../store/db';

/**
 * Covers come from Open Library (https://openlibrary.org/dev/docs/api/covers), loaded on the
 * reader's own device for display. Nothing is bundled in the repo.
 *
 * Open Library limits lookups by ISBN to 100 per IP every 5 minutes, but not lookups by cover id.
 * So we ask the search API once per book for a cover id, cache it, and load images by id.
 * Requests go one at a time with a gap, send no referrer, and stop on the first sign of
 * rate limiting. This is the only module that talks to the network.
 */
const SEARCH = 'https://openlibrary.org/search.json';
const IMG = 'https://covers.openlibrary.org/b/id/';
const GAP_MS = 1100;

export function coverUrl(coverId: number, size: 'S' | 'M' | 'L' = 'M'): string {
  return `${IMG}${coverId}-${size}.jpg?default=false`;
}

export function searchUrl(b: Book): string {
  const q = new URLSearchParams({ fields: 'cover_i', limit: '1' });
  if (b.isbn13 || b.isbn10) q.set('isbn', (b.isbn13 ?? b.isbn10)!);
  else {
    q.set('title', b.title.slice(0, 120));
    if (b.author) q.set('author', b.author.slice(0, 80));
  }
  return `${SEARCH}?${q}`;
}

export function parseCoverId(json: unknown): number {
  const doc = (json as { docs?: Array<{ cover_i?: unknown }> })?.docs?.[0];
  const id = doc?.cover_i;
  return typeof id === 'number' && Number.isInteger(id) && id > 0 ? id : -1;
}

type Listener = (id: string, rec: CoverRecord) => void;

export class CoverLoader {
  private queue: Book[] = [];
  private running = false;
  private stopped = false;
  private urls = new Map<string, string>();
  constructor(
    private store: Store,
    private onCover: Listener,
    private fetcher: typeof fetch = (...a) => fetch(...a),
  ) {}

  /** Object URL (cached blob) or the remote URL, for an <img>. */
  src(id: string, rec: CoverRecord | undefined): string | undefined {
    if (!rec || rec.coverId < 0) return undefined;
    if (rec.blob) {
      let u = this.urls.get(id);
      if (!u) {
        u = URL.createObjectURL(rec.blob);
        this.urls.set(id, u);
      }
      return u;
    }
    return coverUrl(rec.coverId);
  }

  /** Ask for covers; the first books in the list load first. */
  want(books: Book[]): void {
    const queued = new Set(this.queue.map((b) => b.id));
    const fresh = books.filter((b) => !queued.has(b.id));
    this.queue = [...fresh, ...this.queue];
    void this.pump();
  }

  stop(): void {
    this.stopped = true;
    this.queue = [];
  }

  private async pump(): Promise<void> {
    if (this.running || this.stopped) return;
    this.running = true;
    try {
      while (this.queue.length && !this.stopped) {
        const b = this.queue.shift()!;
        const have = await this.store.getCover(b.id);
        if (have && (have.coverId < 0 || have.blob || have.cors === false)) {
          this.onCover(b.id, have);
          continue;
        }
        const rec = await this.lookup(b, have);
        if (!rec) break; // rate limited or offline: stop quietly, title tiles stay
        await this.store.putCover(b.id, rec);
        this.onCover(b.id, rec);
        await new Promise((r) => setTimeout(r, GAP_MS));
      }
    } finally {
      this.running = false;
    }
  }

  private async lookup(b: Book, have: CoverRecord | undefined): Promise<CoverRecord | null> {
    const init: RequestInit = { referrerPolicy: 'no-referrer', credentials: 'omit', mode: 'cors' };
    let coverId = have?.coverId;
    if (coverId === undefined) {
      try {
        const res = await this.fetcher(searchUrl(b), init);
        if (res.status === 429 || res.status === 403) return null;
        coverId = res.ok ? parseCoverId(await res.json()) : -1;
      } catch {
        return null;
      }
    }
    if (coverId < 0) return { coverId: -1, at: Date.now() };
    // Fetch the image itself so the share picture can draw it without tainting the canvas.
    // If the image host doesn't allow that (no CORS), keep the id: <img> can still show it.
    try {
      const res = await this.fetcher(coverUrl(coverId), init);
      if (res.status === 404) return { coverId: -1, at: Date.now() };
      if (!res.ok) return { coverId, cors: false, at: Date.now() };
      const blob = await res.blob();
      return blob.type.startsWith('image/') && blob.size > 200 ? { coverId, blob, at: Date.now() } : { coverId: -1, at: Date.now() };
    } catch {
      return { coverId, cors: false, at: Date.now() };
    }
  }
}
