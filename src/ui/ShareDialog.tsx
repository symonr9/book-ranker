import { useEffect, useRef, useState } from 'preact/hooks';
import { DEFAULT_PALETTE, drawPicture, shareOrDownload, toBlob, type Palette, type PictureItem } from '../share/picture';
import type { Book } from '../core/types';
import { useCovers } from './covers';
import { Dialog } from './Dialog';

/** The page's own colours and fonts, resolved (light-dark() included), so the picture matches the design. */
function pagePalette(): Palette {
  const probe = document.createElement('span');
  document.body.append(probe);
  const color = (v: string, fallback: string) => {
    probe.style.color = `var(${v})`;
    return getComputedStyle(probe).color || fallback;
  };
  const root = getComputedStyle(document.documentElement);
  const font = (v: string, fallback: string) => root.getPropertyValue(v).trim() || fallback;
  const p: Palette = {
    bg: color('--bg', DEFAULT_PALETTE.bg),
    ink: color('--ink', DEFAULT_PALETTE.ink),
    mute: color('--mute', DEFAULT_PALETTE.mute),
    acc: color('--acc', DEFAULT_PALETTE.acc),
    accInk: color('--acc-ink', DEFAULT_PALETTE.accInk),
    tile: color('--card', DEFAULT_PALETTE.tile),
    display: font('--serif', DEFAULT_PALETTE.display),
    sans: font('--sans', DEFAULT_PALETTE.sans),
  };
  probe.remove();
  return p;
}

/**
 * Draw first, share on a second tap. Safari only lets a page open the share sheet right after a
 * tap, and drawing with covers can take longer than that allowance lasts.
 */
export function ShareDialog(props: { open: boolean; onClose: () => void; books: Book[]; what: string; year?: number; totalRanked: number }) {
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
      const palette = pagePalette();
      // Make sure the design's fonts are loaded before drawing text with them.
      try {
        await Promise.all([document.fonts.load(`700 60px ${palette.display}`), document.fonts.load(`600 20px ${palette.sans}`)]);
      } catch {
        /* draw with fallbacks */
      }
      const canvas = (canvasRef.current ??= document.createElement('canvas'));
      const what = props.what ? `${props.what.toLowerCase()} ` : '';
      drawPicture(canvas, items, {
        heading: `My top ${top.length} ${what}books${props.year ? ` of ${props.year}` : ''}`,
        subheading: `From ${props.totalRanked} books ranked`,
        footer: 'Ranked with Book Ranker',
        palette,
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
  }, [props.open, n, ids, covers.on, props.what, props.year]);

  const filename = `my-top-${top.length}-books${props.year ? `-${props.year}` : ''}.png`;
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
