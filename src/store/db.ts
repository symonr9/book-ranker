import type { Book, Entry } from '../core/types';

/** Everything Book Ranker keeps. All of it lives in this browser, nowhere else. */
export interface Saved {
  schema: 1;
  source: 'demo' | 'import';
  books: Book[];
  log: Entry[];
  /** null = not asked yet. */
  coversOn: boolean | null;
}

export interface Store {
  load(): Promise<Saved | null>;
  save(s: Saved): Promise<void>;
  clear(): Promise<void>;
  getCover(key: string): Promise<CoverRecord | undefined>;
  putCover(key: string, rec: CoverRecord): Promise<void>;
}

/** coverId -1 means "looked up, none found". blob is absent when the image couldn't be fetched with CORS. */
export interface CoverRecord {
  coverId: number;
  blob?: Blob;
  /** false when the image host refused a CORS fetch; <img> still shows it, the share picture uses a tile. */
  cors?: false;
  at: number;
}

const DB = 'book-ranker';
const VERSION = 1;

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains('kv')) db.createObjectStore('kv');
      if (!db.objectStoreNames.contains('covers')) db.createObjectStore('covers');
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function run<T>(db: IDBDatabase, store: string, mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, mode);
    const req = fn(tx.objectStore(store));
    tx.oncomplete = () => resolve(req.result);
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

/** Migrations from older saved formats go here, one per schema version. */
export function migrate(raw: unknown): Saved | null {
  if (!raw || typeof raw !== 'object') return null;
  const s = raw as Partial<Saved>;
  if (s.schema !== 1 || !Array.isArray(s.books) || !Array.isArray(s.log)) return null;
  return {
    schema: 1,
    source: s.source === 'import' ? 'import' : 'demo',
    books: s.books,
    log: s.log,
    coversOn: typeof s.coversOn === 'boolean' ? s.coversOn : null,
  };
}

export function idbStore(): Store {
  let dbp: Promise<IDBDatabase> | null = null;
  const db = () => (dbp ??= open());
  return {
    async load() {
      return migrate(await run(await db(), 'kv', 'readonly', (s) => s.get('state')));
    },
    async save(state) {
      await run(await db(), 'kv', 'readwrite', (s) => s.put(state, 'state'));
    },
    async clear() {
      const d = await db();
      await run(d, 'kv', 'readwrite', (s) => s.clear());
      await run(d, 'covers', 'readwrite', (s) => s.clear());
    },
    async getCover(key) {
      return run<CoverRecord | undefined>(await db(), 'covers', 'readonly', (s) => s.get(key));
    },
    async putCover(key, rec) {
      await run(await db(), 'covers', 'readwrite', (s) => s.put(rec, key));
    },
  };
}

/** In-memory store for tests and for browsers where IndexedDB is unavailable (some private modes). */
export function memoryStore(initial: Saved | null = null): Store & { saved: Saved | null } {
  const covers = new Map<string, CoverRecord>();
  const m = {
    saved: initial,
    async load() {
      return m.saved ? structuredClone(m.saved) : null;
    },
    async save(s: Saved) {
      m.saved = structuredClone(s);
    },
    async clear() {
      m.saved = null;
      covers.clear();
    },
    async getCover(key: string) {
      return covers.get(key);
    },
    async putCover(key: string, rec: CoverRecord) {
      covers.set(key, rec);
    },
  };
  return m;
}

/**
 * Only one tab may write at a time, so two open tabs can't overwrite each other's answers.
 * Resolves true if this tab holds the lock. The lock is held until the tab closes.
 */
export function claimWriter(): Promise<boolean> {
  if (!('locks' in navigator)) return Promise.resolve(true);
  return new Promise((resolve) => {
    navigator.locks
      .request('book-ranker-writer', { ifAvailable: true }, (lock) => {
        resolve(!!lock);
        return lock ? new Promise<void>(() => {}) : undefined;
      })
      .catch(() => resolve(true));
  });
}

/** Ask the browser not to clear our data under storage pressure. */
export async function askPersist(): Promise<boolean> {
  try {
    return (await navigator.storage?.persist?.()) ?? false;
  } catch {
    return false;
  }
}
