import { useCallback, useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { DEMO_BOOKS, DEMO_LOG } from '../core/demo/library';
import { applyEntry, replay, undo as undoLog, type Ranking } from '../core/rank/replay';
import type { Book, Details, Entry } from '../core/types';
import { claimWriter, type Saved, type Store } from '../store/db';

export const demoState = (): Saved => ({ schema: 2, source: 'demo', books: DEMO_BOOKS, log: DEMO_LOG, coversOn: true, details: new Map(), backup: {} });

const dirty = (s: Saved): Saved['backup'] => (s.backup.dirty ? s.backup : { ...s.backup, dirty: true });

export interface Library {
  ready: boolean;
  readOnly: boolean;
  saveFailed: boolean;
  state: Saved;
  byId: Map<string, Book>;
  ranking: Ranking;
  /** The ranking as of the last change, even before a re-render (for guarding quick double taps). */
  rankingNow(): Ranking;
  /** Bumps on every change so memoized views recompute. */
  version: number;
  /** Bumps only when the order changes (not on head-to-head picks), so the long list can skip re-rendering. */
  orderVersion: number;
  add(entries: Entry[]): void;
  undo(): void;
  replace(next: Saved): void;
  setCovers(on: boolean): void;
  /** Change notes and ratings. Saved like everything else; never touches the ranking. */
  setDetails(fn: (d: ReadonlyMap<string, Details>) => Map<string, Details>): void;
  /** Record a backup (at) or a Not now on the reminder (snoozed). */
  setBackup(patch: Partial<Saved['backup']>): void;
}

/**
 * Holds the library and its log. New answers are applied to the ranking in place (fast at any
 * size); undo and imports replay the whole log. Every change is saved to the store.
 */
export function useLibrary(store: Store): Library {
  const [state, setState] = useState<Saved>(demoState);
  const [ready, setReady] = useState(false);
  const [readOnly, setReadOnly] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const [version, setVersion] = useState(0);
  const [orderVersion, setOrderVersion] = useState(0);
  const rankingRef = useRef<Ranking>(replay(state.books, state.log));
  const knownRef = useRef(new Set(state.books.map((b) => b.id)));
  const stateRef = useRef(state);
  // No change is accepted until the saved library has loaded, so a tap on the demo can't be
  // saved over a returning reader's ranking.
  const canWrite = useRef(false);

  // Each change starts a save at once, so a reload or a closed tab right after a pick keeps it.
  // While one save is running, later changes wait and are written together when it ends.
  const pending = useRef<Saved | null>(null);
  const saving = useRef(false);
  const flush = useCallback(() => {
    if (saving.current) return;
    saving.current = true;
    void (async () => {
      while (pending.current) {
        const s = pending.current;
        pending.current = null;
        try {
          await store.save(s);
          setSaveFailed(false);
        } catch {
          setSaveFailed(true);
        }
      }
      saving.current = false;
    })();
  }, [store]);
  const persist = useCallback(
    (s: Saved) => {
      pending.current = s;
      flush();
    },
    [flush],
  );
  useEffect(() => {
    const onHide = () => {
      if (document.visibilityState === 'hidden') flush();
    };
    document.addEventListener('visibilitychange', onHide);
    window.addEventListener('pagehide', flush);
    return () => {
      document.removeEventListener('visibilitychange', onHide);
      window.removeEventListener('pagehide', flush);
    };
  }, [flush]);

  const reset = useCallback((s: Saved) => {
    stateRef.current = s;
    knownRef.current = new Set(s.books.map((b) => b.id));
    rankingRef.current = replay(s.books, s.log);
    setState(s);
    setVersion((n) => n + 1);
    setOrderVersion((n) => n + 1);
  }, []);

  useEffect(() => {
    let alive = true;
    (async () => {
      const [writer, saved] = await Promise.all([claimWriter(), store.load().catch(() => null)]);
      if (!alive) return;
      setReadOnly(!writer);
      pending.current = null;
      if (saved) reset(saved);
      canWrite.current = writer;
      setReady(true);
    })();
    return () => {
      alive = false;
    };
  }, [store, reset]);

  const add = useCallback(
    (entries: Entry[]) => {
      if (!canWrite.current || !entries.length) return;
      const s = { ...stateRef.current, log: [...stateRef.current.log, ...entries], backup: dirty(stateRef.current) };
      for (const e of entries) applyEntry(rankingRef.current, knownRef.current, e);
      stateRef.current = s;
      setState(s);
      setVersion((n) => n + 1);
      if (entries.some((e) => e.t !== 'cmp')) setOrderVersion((n) => n + 1);
      persist(s);
    },
    [persist, readOnly],
  );

  const undo = useCallback(() => {
    if (!canWrite.current || !stateRef.current.log.length) return;
    const s = { ...stateRef.current, log: undoLog(stateRef.current.log), backup: dirty(stateRef.current) };
    reset(s);
    persist(s);
  }, [persist, readOnly, reset]);

  const replace = useCallback(
    (next: Saved) => {
      if (!canWrite.current) return;
      reset(next);
      persist(next);
    },
    [persist, readOnly, reset],
  );

  const setCovers = useCallback(
    (on: boolean) => {
      const s = { ...stateRef.current, coversOn: on };
      stateRef.current = s;
      setState(s);
      if (canWrite.current) persist(s);
    },
    [persist, readOnly],
  );

  const setDetails = useCallback(
    (fn: (d: ReadonlyMap<string, Details>) => Map<string, Details>) => {
      if (!canWrite.current) return;
      const s = { ...stateRef.current, details: fn(stateRef.current.details), backup: dirty(stateRef.current) };
      stateRef.current = s;
      setState(s);
      setVersion((n) => n + 1);
      persist(s);
    },
    [persist],
  );

  const setBackup = useCallback(
    (patch: Partial<Saved['backup']>) => {
      const s = { ...stateRef.current, backup: { ...stateRef.current.backup, ...patch } };
      stateRef.current = s;
      setState(s);
      if (canWrite.current) persist(s);
    },
    [persist],
  );

  const byId = useMemo(() => new Map(state.books.map((b) => [b.id, b])), [state.books]);
  return { ready, readOnly, saveFailed, state, byId, ranking: rankingRef.current, rankingNow: () => rankingRef.current, version, orderVersion, add, undo, replace, setCovers, setDetails, setBackup };
}
