import { Fragment } from 'preact';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { chooseShelves } from '../core/import/goodreads';
import { surprises } from '../core/rank/insights';
import { mergeImport } from '../core/rank/merge';
import { answer, placeAt, tie, view } from '../core/rank/session';
import { picksLeft } from '../core/rank/search';
import { askPersist, type Store } from '../store/db';
import { isYearShelf, shelfTags, yearsIn } from '../core/years';
import { makeBackup, readBackup } from '../core/backup';
import type { Book, Entry, Filter, TopN } from '../core/types';
import { Cover, CoversProvider, useCoverLoader } from './covers';
import { Dialog } from './Dialog';
import { ImportDialog, type ImportChoice } from './ImportDialog';
import { ShareDialog } from './ShareDialog';
import { BookIcon, HiddenIcon, ImageIcon, ImportIcon, MoreIcon, RestoreIcon, SaveIcon, ShareIcon, TrashIcon, UndoIcon } from './icons';
import { demoState, useLibrary } from './useLibrary';

const AUTHOR = 'Symon';

const stars = (r: number) => (r ? `${'★'.repeat(r)}${'☆'.repeat(5 - r)}` : 'Not rated');

export function App({ store }: { store: Store }) {
  const lib = useLibrary(store);
  const covers = useCoverLoader(store, lib.state.coversOn === true);
  const [filter, setFilter] = useState<Filter>({});
  const [mode, setMode] = useState<'h2h' | 'pick'>('pick');
  const [topN, setTopN] = useState<TopN>(0);
  const [moving, setMoving] = useState<string | null>(null);
  const [dialog, setDialog] = useState<'' | 'import' | 'share' | 'out' | 'clear' | 'restore'>('');
  const [restoring, setRestoring] = useState<{ books: Book[]; log: Entry[] } | null>(null);
  const [status, setStatus] = useState('');
  const restoreRef = useRef<HTMLInputElement>(null);

  const { byId, ranking: r } = lib;
  const v = useMemo(() => view(byId, r, filter, topN), [byId, r, filter, topN, lib.version]);
  const visibleBooks = useMemo(() => v.visible.map((id) => byId.get(id)!).filter(Boolean), [lib.orderVersion, filter, byId]);
  const turn = v.turn;
  const pending = turn ? byId.get(turn.id) : undefined;
  const opponent = turn && turn.vs >= 0 ? byId.get(v.visible[turn.vs]!) : undefined;
  const locked = lib.readOnly || !lib.ready;
  const placing = !!moving || (mode === 'pick' && !!pending);
  const subject = moving ? byId.get(moving) : pending;

  // Covers: the current pair and the top 25 first, then the rest of the visible list.
  useEffect(() => {
    if (!covers.on) return;
    const first = [pending, opponent, ...visibleBooks.slice(0, 25)].filter(Boolean) as Book[];
    covers.want([...first, ...visibleBooks.slice(25, 80)]);
  }, [covers.on, pending?.id, opponent?.id, v.visible.slice(0, 25).join()]);

  // Shelf chips: the reader's own shelves (not the exclusive ones, which every book has one of).
  const shelfChips = useMemo(() => {
    const counts = new Map<string, number>();
    const exclusive = new Set(lib.state.books.map((b) => b.exclusiveShelf));
    for (const b of lib.state.books) for (const s of b.shelves) if (!exclusive.has(s) && !isYearShelf(s)) counts.set(s, (counts.get(s) ?? 0) + 1);
    return [...counts].sort((a, b) => b[1] - a[1]).slice(0, 30);
  }, [lib.state.books]);

  const announce = (s: string) => setStatus(s);
  const years = useMemo(() => yearsIn(lib.state.books), [lib.state.books]);
  // "classics", "4-star", "2026" or a mix, for headings and progress lines.
  const what = [filter.shelf, filter.rating !== undefined ? `${filter.rating}-star` : ''].filter(Boolean).join(' ');
  const label = [what, filter.year ? String(filter.year) : ''].filter(Boolean).join(' ');

  function pick(winner: 'new' | 'old') {
    lib.add(answer(r, v, topN, winner));
  }

  // ← and → pick, anywhere on the page, unless a dialog is open or a field has focus.
  const keyRef = useRef<(e: KeyboardEvent) => void>(() => {});
  keyRef.current = (e) => {
    if (!turn || !opponent || placing || mode !== 'h2h' || dialog || e.repeat || e.altKey || e.ctrlKey || e.metaKey) return;
    if ((e.target as HTMLElement)?.closest?.('input, select, textarea, [popover]')) return;
    if (e.key === 'ArrowLeft') pick('new');
    else if (e.key === 'ArrowRight') pick('old');
    else return;
    e.preventDefault();
  };
  useEffect(() => {
    const h = (e: KeyboardEvent) => keyRef.current(e);
    document.addEventListener('keydown', h);
    return () => document.removeEventListener('keydown', h);
  }, []);

  function onImport(c: ImportChoice) {
    const books = chooseShelves(c.result.books, c.shelves);
    if (lib.state.source === 'import') {
      const m = mergeImport(lib.state.books, books, lib.state.log);
      lib.replace({ ...lib.state, books: m.books, log: m.log, coversOn: c.coversOn });
      announce(`Imported. ${m.added} new books to place${m.missing ? `, ${m.missing} not in this file` : ''}.`);
    } else {
      lib.replace({ schema: 1, source: 'import', books, log: [], coversOn: c.coversOn });
      announce(`Imported ${books.length} books.`);
    }
    setFilter({});
    setDialog('');
    void askPersist();
  }

  function backup() {
    const blob = new Blob([JSON.stringify(makeBackup(lib.state.books, lib.state.log))], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `book-ranker-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
  }

  async function restore(input: HTMLInputElement) {
    const file = input.files?.[0];
    input.value = ''; // so choosing the same file again still works
    if (!file) return;
    const res = readBackup(await file.text());
    if (!res.ok) return announce(res.message);
    setRestoring({ books: res.value.books, log: res.value.log });
    setDialog('restore');
  }

  const closeMenu = () => document.getElementById('menu')?.hidePopover?.();

  // The list only changes when the order does, not on every head-to-head pick, so it is memoized:
  // with thousands of books, re-rendering every row on each tap would make picks feel slow.
  const placeRef = useRef<(k: number) => void>(() => {});
  placeRef.current = place;
  const listLocked = locked;
  const rankIndex = useMemo(() => new Map(r.ranked.map((id, i) => [id, i])), [lib.orderVersion]);
  const list = useMemo(
    () => (
      <ol class="list" aria-label="Your ranking">
        {placing && <Gap k={0} onPick={(k) => placeRef.current(k)} />}
        {visibleBooks.map((b, i) => (
          <Fragment key={b.id}>
            <li class={`book${moving === b.id ? ' sel' : ''}${i >= 12 ? ' deferred' : ''}`}>
              <button
                type="button"
                class="book-btn"
                aria-pressed={moving === b.id}
                aria-label={`${i + 1}. ${b.title} by ${b.author}. ${moving === b.id ? 'Moving. Choose a spot, or tap again to cancel.' : 'Tap to move.'}`}
                disabled={listLocked}
                onClick={() => setMoving((m) => (m === b.id ? null : b.id))}
              >
                <span class="n">
                  {i + 1}
                  {label && <small>#{(rankIndex.get(b.id) ?? 0) + 1} all</small>}
                </span>
                <Cover book={b} />
                <span class="meta">
                  <span class="t">{b.title}</span>
                  <span class="a">{b.author}</span>
                  <span class="s">
                    {stars(b.rating)}
                    {b.missing ? ' · not in latest import' : ''}
                  </span>
                  {shelfTags(b).length > 0 && (
                    <span class="tags">
                      {shelfTags(b)
                        .slice(0, 4)
                        .map((t) => (
                          <span class="tag-chip" key={t}>
                            {t}
                          </span>
                        ))}
                      {shelfTags(b).length > 4 && <span class="tag-chip">+{shelfTags(b).length - 4}</span>}
                    </span>
                  )}
                </span>
              </button>
            </li>
            {placing && <Gap k={i + 1} onPick={(k) => placeRef.current(k)} />}
          </Fragment>
        ))}
      </ol>
    ),
    [lib.orderVersion, filter, placing, moving, listLocked, label],
  );

  const s = useMemo(() => surprises(r.ranked, byId), [r, byId, lib.version]);
  const rankedCount = r.ranked.length;
  const demo = lib.state.source === 'demo';

  if (!lib.ready) {
    return (
      <main>
        <h1>Book Ranker</h1>
        <p class="sub" role="status">
          Loading your books…
        </p>
      </main>
    );
  }

  return (
    <CoversProvider value={covers}>
      <main class={placing ? 'placing' : ''}>
        <header class="appbar">
          <div class="brand">
            <BookIcon />
            <h1>Book Ranker</h1>
          </div>
          <div class="actions">
            <button type="button" class="icon-btn" aria-label="Undo" title="Undo" onClick={lib.undo} disabled={!lib.state.log.length || locked}>
              <UndoIcon />
            </button>
            <button type="button" class="icon-btn" aria-label="Share your top books" title="Share" onClick={() => setDialog('share')} disabled={!v.visible.length}>
              <ShareIcon />
            </button>
            <button type="button" class="icon-btn" aria-label="Import Goodreads file" title="Import Goodreads file" disabled={locked} onClick={() => setDialog('import')}>
              <ImportIcon />
            </button>
            <button type="button" class="icon-btn" aria-label="More options" title="More" popovertarget="menu">
              <MoreIcon />
            </button>
          </div>
          <div id="menu" popover="auto" class="menu" aria-label="More options">
            <button type="button" onClick={() => (closeMenu(), backup())}>
              <SaveIcon /> Save a backup file
            </button>
            <button type="button" disabled={locked} onClick={() => (closeMenu(), restoreRef.current?.click())}>
              <RestoreIcon /> Restore from backup
            </button>
            <button type="button" onClick={() => (closeMenu(), setDialog('out'))}>
              <HiddenIcon /> Left out · {r.out.length}
            </button>
            <button type="button" disabled={locked} onClick={() => (closeMenu(), lib.setCovers(!covers.on))}>
              <ImageIcon /> {covers.on ? 'Turn covers off' : 'Turn covers on'}
            </button>
            <button type="button" class="danger" disabled={locked} onClick={() => (closeMenu(), setDialog('clear'))}>
              <TrashIcon /> Clear everything
            </button>
          </div>
          <input ref={restoreRef} type="file" accept=".json,application/json" class="visually-hidden" tabIndex={-1} onChange={(e) => void restore(e.currentTarget as HTMLInputElement)} />
        </header>

        {demo && (
          <p class="demo-note">
            <span>Demo library of classics with sample ratings.</span>
            <button type="button" class="link" disabled={locked} onClick={() => setDialog('import')}>
              Import your Goodreads books
            </button>
          </p>
        )}
        {lib.readOnly && (
          <p class="warn" role="alert">
            Book Ranker is open in another tab, so this one is read-only. Close the other tab and reload to keep ranking here.
          </p>
        )}
        {lib.saveFailed && (
          <p class="warn" role="alert">
            This browser isn't saving your progress (private browsing or full storage). Save a backup file to keep your ranking.
          </p>
        )}

        <div class="controls">
          <div class="seg" role="group" aria-label="How to place books">
            <button type="button" aria-pressed={mode === 'pick'} onClick={() => setMode('pick')}>
              Pick a spot
            </button>
            <button type="button" aria-pressed={mode === 'h2h'} onClick={() => setMode('h2h')}>
              Head to head
            </button>
          </div>
          <select aria-label="Goal" value={topN} onChange={(e) => setTopN(Number((e.currentTarget as HTMLSelectElement).value) as TopN)}>
            <option value={0}>Rank all</option>
            <option value={25}>Top 25</option>
            <option value={10}>Top 10</option>
          </select>
        </div>

        {years.length > 0 && (
          <div class="chips years" role="group" aria-label="Which ranking">
            <button type="button" aria-pressed={filter.year === undefined} onClick={() => setFilter((f) => ({ ...f, year: undefined }))}>
              All time
            </button>
            {years.map(([y, n]) => (
              <button type="button" key={y} aria-pressed={filter.year === y} onClick={() => setFilter((f) => ({ ...f, year: y }))}>
                {y} · {n}
              </button>
            ))}
          </div>
        )}
        <div class="chips" role="group" aria-label="Filter">
          <button
            type="button"
            aria-pressed={!filter.shelf && filter.rating === undefined}
            onClick={() => setFilter((f) => ({ year: f.year }))}
          >
            All shelves
          </button>
          {shelfChips.map(([name, n]) => (
            <button type="button" key={name} aria-pressed={filter.shelf === name} onClick={() => setFilter((f) => ({ year: f.year, shelf: name }))}>
              {name} · {n}
            </button>
          ))}
          {[5, 4, 3, 2, 1].map((k) => (
            <button type="button" key={k} aria-pressed={filter.rating === k} onClick={() => setFilter((f) => ({ year: f.year, rating: k }))}>
              {k}★
            </button>
          ))}
        </div>

        {!turn && !moving && (
          <p class="done">
            {v.visible.length
              ? `All ${v.visible.length}${label ? ` ${label}` : ''} books placed${topN && v.below.length ? `, with your top ${topN} found` : ''}. Tap a book to move it.`
              : 'No books here yet.'}
          </p>
        )}

        {list}

        {topN > 0 && v.below.length > 0 && (
          <details class="below">
            <summary>
              Not in your top {topN} · {v.below.length}
            </summary>
            <p class="note">Switch the goal to Rank everything to place these too. The picks you've made still count.</p>
          </details>
        )}

        {(s.higher.length > 0 || s.lower.length > 0) && (
          <details class="surprises">
            <summary>Surprises: books you ranked far from their stars</summary>
            {s.higher.length > 0 && <SurpriseList title="Higher than their stars" items={s.higher} byId={byId} />}
            {s.lower.length > 0 && <SurpriseList title="Lower than their stars" items={s.lower} byId={byId} />}
          </details>
        )}

        <footer class="site">
          <p>
            Made by {AUTHOR}. Book Ranker reads a Goodreads export file and isn't affiliated with Goodreads. Covers from{' '}
            <a href="https://openlibrary.org" rel="noreferrer">
              Open Library
            </a>
            .
          </p>
        </footer>
        <p class="visually-hidden" role="status">
          {status}
        </p>
      </main>

      {turn && pending && mode === 'h2h' && !moving && (
        <section class="panel" aria-label="Which did you like more?">
          {!opponent ? (
            <>
              <p class="q">{turn.settled ? 'Your earlier picks already place this book' : label ? `Your first ${label} book` : 'Your first book'}</p>
              <div class="pair one">
                <button
                  type="button"
                  onClick={() => lib.add(placeAt(byId, r, v, pending.id, turn.settled ? turn.bounds.lo : 0))}
                  disabled={locked}
                >
                  <Cover book={pending} />
                  <span class="meta">
                    <span class="t">{pending.title}</span>
                    <span class="a">Tap to put it at #{turn.settled ? turn.bounds.lo + 1 : 1}</span>
                  </span>
                </button>
              </div>
            </>
          ) : (
            <>
              <p class="q">Which did you like more?</p>
              <div class="pair">
                <PairCard book={pending} tag="New book" onPick={() => pick('new')} disabled={locked} />
                <PairCard book={opponent} tag={`Now #${turn.vs + 1}`} onPick={() => pick('old')} disabled={locked} />
              </div>
            </>
          )}
          <div class="row">
            <button type="button" onClick={lib.undo} disabled={!lib.state.log.length || locked}>
              Back
            </button>
            <button type="button" onClick={() => lib.add(tie(r, v))} disabled={!opponent || locked}>
              Can't decide
            </button>
            <button type="button" onClick={() => lib.add([{ t: 'later', id: pending.id }])} disabled={v.queue.length < 2 || locked}>
              Later
            </button>
            <button type="button" onClick={() => lib.add([{ t: 'out', id: pending.id }])} disabled={locked}>
              Leave out
            </button>
          </div>
          <p class="k">
            {opponent ? `About ${picksLeft(turn.bounds)} more for this book · ` : ''}
            {v.queue.length} left to place{label ? ` in ${label}` : ''} · ← and → keys pick
          </p>
        </section>
      )}

      {placing && subject && (
        <section class="panel slim" aria-label="Place this book">
          <Cover book={subject} />
          <div class="meta">
            <span class="k">{moving ? 'Moving · tap a spot in the list' : `${stars(subject.rating)} · ${v.queue.length} left to place`}</span>
            <span class="t">{subject.title}</span>
            <span class="a">{subject.author}</span>
          </div>
          <div class="col">
            {moving ? (
              <button type="button" onClick={() => setMoving(null)}>
                Cancel
              </button>
            ) : (
              <>
                <button type="button" onClick={() => lib.add([{ t: 'later', id: subject.id }])} disabled={v.queue.length < 2}>
                  Later
                </button>
                <button type="button" onClick={() => lib.add([{ t: 'out', id: subject.id }])}>
                  Leave out
                </button>
              </>
            )}
          </div>
        </section>
      )}

      <ImportDialog open={dialog === 'import'} onClose={() => setDialog('')} onImport={onImport} replacing={!demo} />
      <ShareDialog open={dialog === 'share'} onClose={() => setDialog('')} books={visibleBooks} what={what} year={filter.year} totalRanked={rankedCount} />
      <Dialog open={dialog === 'out'} title="Left out" onClose={() => setDialog('')}>
        {r.out.length ? (
          <ul class="out-list">
            {r.out.map((id) => {
              const b = byId.get(id);
              return b ? (
                <li key={id}>
                  <Cover book={b} />
                  <span class="meta">
                    <span class="t">{b.title}</span>
                    <span class="a">{b.author}</span>
                  </span>
                  <button type="button" onClick={() => lib.add([{ t: 'back', id }])}>
                    Put back
                  </button>
                </li>
              ) : null;
            })}
          </ul>
        ) : (
          <p class="muted">Nothing left out yet.</p>
        )}
      </Dialog>
      <Dialog open={dialog === 'restore'} title="Replace your ranking?" onClose={() => (setDialog(''), setRestoring(null))}>
        <p>
          This backup has {restoring?.books.length ?? 0} books and {restoring?.log.filter((e) => e.t === 'cmp').length ?? 0} picks. It replaces
          what's in this browser now ({lib.state.books.length} books). Save a backup of the current ranking first if you might want it back.
        </p>
        <form method="dialog" class="row">
          <button value="cancel" autofocus>
            Keep current ranking
          </button>
          <button
            value="restore"
            class="primary"
            onClick={() => {
              if (!restoring || locked) return;
              lib.replace({ schema: 1, source: 'import', books: restoring.books, log: restoring.log, coversOn: lib.state.coversOn });
              announce(`Restored ${restoring.books.length} books.`);
            }}
          >
            Replace with backup
          </button>
        </form>
      </Dialog>
      <Dialog open={dialog === 'clear'} title="Clear everything?" onClose={() => setDialog('')}>
        <p>This deletes your books, ranking and cached covers from this browser. Save a backup file first if you might want them back.</p>
        <form method="dialog" class="row">
          <button value="cancel" autofocus>
            Keep my ranking
          </button>
          <button
            value="clear"
            class="danger"
            onClick={async () => {
              if (locked) return;
              await store.clear();
              lib.replace({ ...demoState(), coversOn: lib.state.coversOn ?? true });
              announce('Cleared. Showing the demo library.');
            }}
          >
            Clear everything
          </button>
        </form>
      </Dialog>
    </CoversProvider>
  );

  function place(k: number) {
    const id = moving ?? pending?.id;
    if (!id) return;
    lib.add(placeAt(byId, r, v, id, k));
    setMoving(null);
    announce(`${byId.get(id)?.title ?? 'Book'} placed at #${k + 1}.`);
  }
}

function Gap({ k, onPick }: { k: number; onPick: (k: number) => void }) {
  return (
    <li class="gap">
      <button type="button" onClick={() => onPick(k)}>
        Put it here · #{k + 1}
      </button>
    </li>
  );
}

function PairCard({ book, tag, onPick, disabled }: { book: Book; tag: string; onPick: () => void; disabled: boolean }) {
  return (
    <button type="button" class="card" onClick={onPick} disabled={disabled}>
      <Cover book={book} />
      <span class="meta">
        <span class="t">{book.title}</span>
        <span class="a">{book.author}</span>
        <span class="tag">{tag}</span>
      </span>
    </button>
  );
}

function SurpriseList({ title, items, byId }: { title: string; items: Array<{ id: string; rank: number; starRank: number }>; byId: Map<string, Book> }) {
  return (
    <>
      <h2>{title}</h2>
      <ul>
        {items.map((x) => {
          const b = byId.get(x.id)!;
          return (
            <li key={x.id}>
              <b>#{x.rank}</b> {b.title} <span class="muted">· {stars(b.rating)}, where its stars alone put it near #{Math.round(x.starRank)}</span>
            </li>
          );
        })}
      </ul>
    </>
  );
}

