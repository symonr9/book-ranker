import type { Book } from '../core/types';
import { shortTitle } from '../core/import/normalize';

export interface PictureItem {
  book: Book;
  /** A same-origin image (cached cover as an object URL), or undefined for a title tile. */
  image?: CanvasImageSource & { width: number; height: number };
}

const W = 1080;
const PAD = 56;
const COLS = 5;
const GAP = 28;
const SERIF = 'Georgia, "Times New Roman", serif';
const SANS = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';

/** Deterministic tile colour from the book id. */
export function tileHue(id: string): number {
  let h = 0;
  for (const ch of id) h = (h * 31 + ch.codePointAt(0)!) % 360;
  return h;
}

/**
 * Break text into lines that fit maxWidth. Splits on spaces, and between characters for scripts
 * written without spaces (Chinese, Japanese, Thai), so long titles never overflow.
 */
export function wrapText(measure: (s: string) => number, text: string, maxWidth: number, maxLines: number): string[] {
  const units = /\s/.test(text) ? text.split(/(\s+)/u).filter(Boolean) : [...text];
  const lines: string[] = [];
  let cur = '';
  for (const u of units) {
    const next = cur + u;
    if (measure(next.trim()) <= maxWidth || !cur.trim()) {
      cur = next;
      // A single unit wider than the line (a very long word): break it by characters.
      while (measure(cur.trim()) > maxWidth && cur.length > 1) {
        let cut = cur.length - 1;
        while (cut > 1 && measure(cur.slice(0, cut)) > maxWidth) cut--;
        lines.push(cur.slice(0, cut).trim());
        cur = cur.slice(cut);
      }
    } else {
      lines.push(cur.trim());
      cur = u.trimStart();
    }
  }
  if (cur.trim()) lines.push(cur.trim());
  if (lines.length > maxLines) {
    lines.length = maxLines;
    let last = lines[maxLines - 1]!;
    while (last && measure(last + '…') > maxWidth) last = [...last].slice(0, -1).join('');
    lines[maxLines - 1] = last + '…';
  }
  return lines;
}

const isRtl = (s: string) => /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufeff]/u.test(s);

export interface Palette {
  bg: string;
  ink: string;
  mute: string;
  acc: string;
  accInk: string;
  tile: string;
  display: string;
  sans: string;
}

export const DEFAULT_PALETTE: Palette = {
  bg: '#15130f',
  ink: '#f3eee6',
  mute: '#a8a093',
  acc: '#c2410c',
  accInk: '#ffffff',
  tile: '#2a2620',
  display: SERIF,
  sans: SANS,
};

export interface PictureOptions {
  heading: string;
  subheading: string;
  footer: string;
  palette?: Palette;
}

/** Draw the top-N picture. Returns the canvas; the caller turns it into a PNG. */
export function drawPicture(canvas: HTMLCanvasElement, items: PictureItem[], o: PictureOptions): HTMLCanvasElement {
  const rows = Math.max(1, Math.ceil(items.length / COLS));
  const cw = (W - PAD * 2 - GAP * (COLS - 1)) / COLS;
  const ch = Math.round(cw * 1.5);
  const rowH = ch + 62 + 40;
  const top = 210;
  const H = top + rows * rowH + 70;
  canvas.width = W;
  canvas.height = H;
  const x = canvas.getContext('2d');
  if (!x) return canvas;
  const p = o.palette ?? DEFAULT_PALETTE;

  x.fillStyle = p.bg;
  x.fillRect(0, 0, W, H);
  x.textBaseline = 'top';
  x.fillStyle = p.ink;
  x.font = `700 60px ${p.display}`;
  x.fillText(o.heading, PAD, 64, W - PAD * 2);
  x.fillStyle = p.mute;
  x.font = `400 26px ${p.sans}`;
  x.fillText(o.subheading, PAD, 140, W - PAD * 2);

  items.forEach((it, i) => {
    const c = i % COLS;
    const r = Math.floor(i / COLS);
    const px = PAD + c * (cw + GAP);
    const py = top + r * rowH;
    const title = shortTitle(it.book.title);
    if (it.image && it.image.width > 0) {
      x.fillStyle = p.tile;
      x.fillRect(px, py, cw, ch);
      const s = Math.max(cw / it.image.width, ch / it.image.height);
      const dw = it.image.width * s;
      const dh = it.image.height * s;
      x.save();
      x.beginPath();
      x.rect(px, py, cw, ch);
      x.clip();
      x.drawImage(it.image, px + (cw - dw) / 2, py + (ch - dh) / 2, dw, dh);
      x.restore();
    } else {
      // Title tile: the book's name on a colour of its own.
      x.fillStyle = `hsl(${tileHue(it.book.id)} 35% 30%)`;
      x.fillRect(px, py, cw, ch);
      x.fillStyle = '#f3eee6';
      x.font = `700 22px ${p.display}`;
      x.direction = isRtl(title) ? 'rtl' : 'ltr';
      x.textAlign = 'center';
      const lines = wrapText((s) => x.measureText(s).width, title, cw - 24, 6);
      lines.forEach((l, k) => x.fillText(l, px + cw / 2, py + 56 + k * 28));
      x.textAlign = 'left';
      x.direction = 'ltr';
    }
    // Rank badge
    x.fillStyle = p.acc;
    x.beginPath();
    x.arc(px + 24, py + 24, 24, 0, Math.PI * 2);
    x.fill();
    x.fillStyle = p.accInk;
    x.font = `700 24px ${p.display}`;
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.fillText(String(i + 1), px + 24, py + 25);
    x.textAlign = 'left';
    x.textBaseline = 'top';
    // Caption
    x.fillStyle = p.ink;
    x.font = `600 20px ${p.sans}`;
    x.direction = isRtl(title) ? 'rtl' : 'ltr';
    const lx = x.direction === 'rtl' ? px + cw : px;
    wrapText((s) => x.measureText(s).width, title, cw, 2).forEach((l, k) => x.fillText(l, lx, py + ch + 10 + k * 25));
    x.direction = 'ltr';
  });

  x.fillStyle = p.mute;
  x.font = `400 20px ${p.sans}`;
  x.fillText(o.footer, PAD, H - 46, W - PAD * 2);
  return canvas;
}

export function toBlob(canvas: HTMLCanvasElement): Promise<Blob | null> {
  return new Promise((r) => canvas.toBlob(r, 'image/png'));
}

/** Share with the system sheet when the browser can share files; otherwise download. */
export async function shareOrDownload(blob: Blob, filename: string): Promise<'shared' | 'downloaded' | 'cancelled'> {
  const file = new File([blob], filename, { type: 'image/png' });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: 'My top books' });
      return 'shared';
    } catch (e) {
      if ((e as DOMException)?.name === 'AbortError') return 'cancelled';
      // NotAllowedError (no fresh tap) and others fall through to a download.
    }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
  return 'downloaded';
}
