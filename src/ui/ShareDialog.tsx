import { useEffect, useRef, useState } from 'preact/hooks';
import { drawPicture, shareOrDownload, toBlob, type PictureItem } from '../share/picture';
import type { Book } from '../core/types';
import { useCovers } from './covers';
import { Dialog } from './Dialog';

/**
 * Draw first, share on a second tap. Safari only lets a page open the share sheet right after a
 * tap, and drawing with covers can take longer than that allowance lasts.
 */
export function ShareDialog(props: { open: boolean; onClose: () => void; books: Book[]; label: string; totalRanked: number }) {
  const covers = useCovers();
  const [n, setN] = useState<10 | 25>(10);
  const [blob, setBlob] = useState<Blob | null>(null);
  const [url, setUrl] = useState('');
  const [note, setNote] = useState('');
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const top = props.books.slice(0, n);
  const ids = top.map((b) => b.id).join(',');

  useEffect(() => {
    if (!props.open) return;
    let alive = true;
    setBlob(null);
    setNote('');
    (async () => {
      const items: PictureItem[] = await Promise.all(
        top.map(async (book) => {
          const rec = covers.on ? covers.get(book.id) : undefined;
          if (rec?.blob) {
            try {
              return { book, image: await createImageBitmap(rec.blob) };
            } catch {
              /* fall through to a tile */
            }
          }
          return { book };
        }),
      );
      if (!alive) return;
      const canvas = (canvasRef.current ??= document.createElement('canvas'));
      const what = props.label ? `${props.label.toLowerCase()} ` : '';
      drawPicture(canvas, items, {
        heading: `My top ${top.length} ${what}books`,
        subheading: `From ${props.totalRanked} books ranked`,
        footer: 'Ranked with Book Ranker',
      });
      const b = await toBlob(canvas);
      if (!alive || !b) return;
      setBlob(b);
      setUrl((old) => {
        if (old) URL.revokeObjectURL(old);
        return URL.createObjectURL(b);
      });
    })();
    return () => {
      alive = false;
    };
  }, [props.open, n, ids, covers.on]);

  const filename = `my-top-${top.length}-books.png`;
  return (
    <Dialog open={props.open} title="Share your top books" onClose={props.onClose}>
      <div class="seg" role="group" aria-label="How many books">
        {([10, 25] as const).map((k) => (
          <button type="button" aria-pressed={n === k} onClick={() => setN(k)} key={k} disabled={k === 25 && props.books.length <= 10}>
            Top {k}
          </button>
        ))}
      </div>
      <div class="preview">{url ? <img src={url} alt={`Your top ${top.length} books`} /> : <p class="muted">Drawing your picture…</p>}</div>
      <div class="row">
        <button
          type="button"
          class="primary"
          disabled={!blob}
          onClick={async () => {
            if (!blob) return;
            const r = await shareOrDownload(blob, filename);
            setNote(r === 'downloaded' ? 'Saved to your downloads.' : r === 'shared' ? 'Shared.' : '');
          }}
        >
          Share or save
        </button>
      </div>
      <p class="note" role="status">
        {note}
      </p>
    </Dialog>
  );
}
