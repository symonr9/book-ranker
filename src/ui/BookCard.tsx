import { useEffect, useRef, useState } from 'preact/hooks';
import { averageScore } from '../core/details';
import { CATEGORIES, NOTE_MAX, type Book, type Category, type Details, type Score } from '../core/types';
import { Cover } from './covers';
import { Dialog } from './Dialog';
import { MoveIcon } from './icons';

const stars = (r: number) => (r ? `${'★'.repeat(r)}${'☆'.repeat(5 - r)}` : 'not rated');

/**
 * Tap a book: its own card, with detailed ratings by category and a private note.
 * Each change saves on its own. Notes are never put in the share picture.
 */
export function BookCard(props: {
  book: Book;
  rank: number | undefined;
  details: Details | undefined;
  readOnly: boolean;
  onScore: (cat: Category, score: Score | 0) => void;
  onNote: (note: string) => void;
  onMove: (() => void) | undefined;
  onClose: () => void;
}) {
  const { book, details: d, readOnly } = props;
  // The note is edited locally and saved shortly after typing stops, and when the card closes,
  // so a fast typist never waits on a save and a trailing space isn't trimmed mid-word.
  const [note, setNote] = useState(d?.note ?? '');
  const latest = useRef(note);
  const saved = useRef(note);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const flush = () => {
    clearTimeout(timer.current);
    if (latest.current !== saved.current) {
      saved.current = latest.current;
      props.onNote(latest.current);
    }
  };
  const flushRef = useRef(flush);
  flushRef.current = flush;
  useEffect(() => () => flushRef.current(), []);

  const avg = averageScore(d);
  return (
    <Dialog open title={book.title} onClose={() => (flush(), props.onClose())}>
      <div class="bc-head">
        <Cover book={book} size="md" />
        <div class="meta">
          <span class="a">{book.author}</span>
          <span class="k">
            {props.rank !== undefined ? `#${props.rank + 1} in your ranking` : 'Not placed yet'} · Goodreads {stars(book.rating)}
          </span>
          {avg !== undefined && <span class="k">Your category average {avg}</span>}
        </div>
      </div>

      <fieldset class="scores" disabled={readOnly}>
        <legend>Your ratings</legend>
        {CATEGORIES.map((c) => {
          const cur = d?.scores?.[c.key] ?? 0;
          return (
            <div class="score-row" key={c.key} role="group" aria-label={c.label}>
              <span class="score-label">{c.label}</span>
              <span class="stars">
                {([1, 2, 3, 4, 5] as const).map((n) => (
                  <button
                    type="button"
                    key={n}
                    class={n <= cur ? 'on' : ''}
                    aria-label={`${c.label}: ${n} of 5`}
                    aria-pressed={n === cur}
                    // Tapping the current score again clears it.
                    onClick={() => props.onScore(c.key, n === cur ? 0 : n)}
                  >
                    {n <= cur ? '★' : '☆'}
                  </button>
                ))}
              </span>
            </div>
          );
        })}
      </fieldset>

      <label class="note-field">
        <span>Notes</span>
        <textarea
          value={note}
          maxLength={NOTE_MAX}
          rows={4}
          disabled={readOnly}
          placeholder="What stayed with you"
          onInput={(e) => {
            const t = (e.currentTarget as HTMLTextAreaElement).value;
            setNote(t);
            latest.current = t;
            clearTimeout(timer.current);
            timer.current = setTimeout(flush, 600);
          }}
          onBlur={flush}
        />
      </label>
      <p class="note">Notes and ratings stay in this browser and in your backup files. The share picture never shows them.</p>

      <div class="row end">
        {props.onMove && (
          <button type="button" onClick={() => (flush(), props.onMove!())} disabled={readOnly}>
            <MoveIcon /> Move in ranking
          </button>
        )}
        <form method="dialog">
          <button class="primary">Done</button>
        </form>
      </div>
    </Dialog>
  );
}
