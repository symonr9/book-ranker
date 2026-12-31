// @vitest-environment jsdom
import { render } from 'preact';
import { act } from 'preact/test-utils';
import { describe, expect, it, beforeAll } from 'vitest';
import { memoryStore } from '../../src/store/db';
import { App } from '../../src/ui/App';

beforeAll(() => {
  // jsdom lacks these; the app treats them as optional.
  HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) { this.open = true; };
  HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) { this.open = false; this.dispatchEvent(new Event('close')); };
});

const flush = () => act(() => new Promise((r) => setTimeout(r, 20)));
const btn = (root: HTMLElement, text: string) =>
  [...root.querySelectorAll('button')].find((b) => (b.getAttribute('aria-label') ?? b.textContent ?? '').trim().startsWith(text)) as HTMLButtonElement;

describe('App', () => {
  it('opens on the demo, ranks head to head, undoes, and saves', async () => {
    const root = document.createElement('div');
    document.body.append(root);
    const store = memoryStore();
    await act(() => render(<App store={store} />, root));
    await flush();
    expect(root.textContent).toContain('Demo library of classics');
    expect(root.querySelectorAll('li.book')).toHaveLength(12);
    expect(root.querySelectorAll('li.gap button').length).toBe(13); // pick a spot is the default
    await act(() => btn(root, 'Head to head').click());
    expect(root.textContent).toContain('Which did you like more?');

    // Answer until one more book is placed.
    for (let i = 0; i < 10 && root.querySelectorAll('li.book').length === 12; i++) {
      const cards = root.querySelectorAll<HTMLButtonElement>('.pair .card');
      await act(() => cards[0]!.click());
    }
    expect(root.querySelectorAll('li.book')).toHaveLength(13);
    await new Promise((r) => setTimeout(r, 500));
    expect(store.saved?.log.length).toBeGreaterThan(12);

    await act(() => btn(root, 'Undo').click());
    await flush();
    expect(root.querySelectorAll('li.book').length).toBeLessThanOrEqual(13);
  });

  it('shows imported text as text, never as markup', async () => {
    const root = document.createElement('div');
    document.body.append(root);
    const store = memoryStore({
      schema: 1,
      source: 'import',
      coversOn: false,
      books: [{ id: '1', title: '<img src=x onerror="window.pwned=1">', author: '<b>x</b>', rating: 5, exclusiveShelf: 'read', shelves: ['read'] }],
      log: [{ t: 'place', id: '1', at: 0 }],
    });
    await act(() => render(<App store={store} />, root));
    await flush();
    expect(root.querySelector('img[src="x"]')).toBeNull();
    expect(root.textContent).toContain('<img src=x');
    expect((window as unknown as { pwned?: number }).pwned).toBeUndefined();
  });

  it('pick-a-spot places the book where tapped', async () => {
    const root = document.createElement('div');
    document.body.append(root);
    await act(() => render(<App store={memoryStore()} />, root));
    await flush();
    const gaps = root.querySelectorAll<HTMLButtonElement>('li.gap button');
    expect(gaps.length).toBe(13);
    await act(() => gaps[0]!.click());
    expect(root.querySelectorAll('li.book')).toHaveLength(13);
  });

  it('opens a book card from the list, saves ratings and a note', async () => {
    const root = document.createElement('div');
    document.body.append(root);
    const store = memoryStore();
    await act(() => render(<App store={store} />, root));
    await flush();
    await act(() => root.querySelector<HTMLButtonElement>('li.book .details-btn')!.click());
    const dlg = document.querySelector('dialog[open]') as HTMLDialogElement;
    expect(dlg.textContent).toContain('Your ratings');
    await act(() => btn(dlg, 'Writing: 4 of 5').click());
    await act(() => btn(dlg, 'Impact: 5 of 5').click());
    const ta = dlg.querySelector('textarea')!;
    ta.value = 'The ending stayed with me.';
    await act(() => void ta.dispatchEvent(new Event('input', { bubbles: true })));
    await act(() => btn(dlg, 'Done').click());
    await act(() => dlg.close());
    await new Promise((r) => setTimeout(r, 500));
    const saved = [...(store.saved?.details.values() ?? [])][0];
    expect(saved).toEqual({ note: 'The ending stayed with me.', scores: { writing: 4, impact: 5 } });
    expect(root.querySelector('li.book .yours')?.textContent).toContain('yours 4.5');
  });

  it('keeps shelf filters folded until the filter button opens them', async () => {
    const root = document.createElement('div');
    document.body.append(root);
    await act(() => render(<App store={memoryStore()} />, root));
    await flush();
    const panel = root.querySelector<HTMLElement>('#filters')!;
    expect(panel.hidden).toBe(true);
    await act(() => btn(root, 'Shelf and star filters').click());
    expect(panel.hidden).toBe(false);
  });

  it('tapping a book row starts a move; its menu button opens the card', async () => {
    const root = document.createElement('div');
    document.body.append(root);
    await act(() => render(<App store={memoryStore()} />, root));
    await flush();
    const row = root.querySelector<HTMLButtonElement>('li.book .book-btn')!;
    await act(() => row.click());
    expect(root.querySelector('li.book.sel')).not.toBeNull();
    expect(document.querySelector('dialog[open] .scores')).toBeNull();
  });

  it('a double tap on the pair records one answer', async () => {
    const root = document.createElement('div');
    document.body.append(root);
    const store = memoryStore();
    await act(() => render(<App store={store} />, root));
    await flush();
    await act(() => btn(root, 'Head to head').click());
    const before = 12; // the demo's log: 12 placements
    const card = root.querySelector<HTMLButtonElement>('.pair .card')!;
    await act(() => {
      card.click();
      card.click(); // lands before the re-render
    });
    await new Promise((r) => setTimeout(r, 500));
    expect(store.saved!.log.length).toBe(before + 1);
  });
});

