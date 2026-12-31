import { createContext } from 'preact';
import { useContext, useEffect, useMemo, useState } from 'preact/hooks';
import { CoverLoader } from '../covers/openlibrary';
import { tileHue } from '../share/picture';
import { shortTitle } from '../core/import/normalize';
import type { CoverRecord, Store } from '../store/db';
import type { Book } from '../core/types';

export interface Covers {
  on: boolean;
  get(id: string): CoverRecord | undefined;
  src(id: string): string | undefined;
  want(books: Book[]): void;
}

const Ctx = createContext<Covers>({ on: false, get: () => undefined, src: () => undefined, want: () => {} });
export const useCovers = () => useContext(Ctx);
export const CoversProvider = Ctx.Provider;

export function useCoverLoader(store: Store, on: boolean): Covers {
  const [recs, setRecs] = useState(() => new Map<string, CoverRecord>());
  const loader = useMemo(
    () =>
      new CoverLoader(store, (id, rec) =>
        setRecs((m) => {
          if (m.get(id) === rec) return m;
          const next = new Map(m);
          next.set(id, rec);
          return next;
        }),
      ),
    [store],
  );
  useEffect(() => () => loader.stop(), [loader]);
  return useMemo(
    () => ({
      on,
      get: (id) => recs.get(id),
      src: (id) => (on ? loader.src(id, recs.get(id)) : undefined),
      want: (books) => {
        if (on) loader.want(books);
      },
    }),
    [on, recs, loader],
  );
}

/** A cover image, or a title tile in a colour of its own when there's no cover. */
export function Cover({ book, size = 'sm' }: { book: Book; size?: 'sm' | 'md' }) {
  const covers = useCovers();
  const src = covers.src(book.id);
  const [failed, setFailed] = useState(false);
  if (src && !failed) {
    return (
      <img
        class={`cover cover-${size}`}
        src={src}
        alt=""
        loading="lazy"
        decoding="async"
        referrerpolicy="no-referrer"
        onError={() => setFailed(true)}
      />
    );
  }
  return (
    <span class={`cover cover-${size} tile`} style={{ '--h': String(tileHue(book.id)) }} aria-hidden="true">
      {shortTitle(book.title)}
    </span>
  );
}
