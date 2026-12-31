import { useState } from 'preact/hooks';
import { DEFAULT_SHELVES, MAX_BYTES, friendlyError, parseGoodreads, type ImportResult } from '../core/import/goodreads';
import { Dialog } from './Dialog';

export interface ImportChoice {
  result: ImportResult;
  shelves: string[];
  coversOn: boolean;
}

/** Pick a file, choose which shelves count, and answer the covers question once. */
export function ImportDialog(props: { open: boolean; onClose: () => void; onImport: (c: ImportChoice) => void; replacing: boolean }) {
  const [error, setError] = useState('');
  const [result, setResult] = useState<ImportResult | null>(null);
  const [chosen, setChosen] = useState<string[]>(DEFAULT_SHELVES);
  const [dragging, setDragging] = useState(false);

  const close = () => {
    setError('');
    setResult(null);
    props.onClose();
  };

  async function readFile(file: File | undefined) {
    setError('');
    if (!file) return;
    if (file.size > MAX_BYTES) {
      setError(friendlyError({ kind: 'too-big', bytes: file.size }));
      return;
    }
    const r = parseGoodreads(await file.text());
    if (!r.ok) {
      setError(friendlyError(r.error));
      return;
    }
    setResult(r.value);
    const exclusive = r.value.shelves.filter((s) => s.exclusive).map((s) => s.name);
    setChosen(exclusive.includes('read') ? ['read'] : exclusive.slice(0, 1));
  }

  const exclusive = result?.shelves.filter((s) => s.exclusive) ?? [];
  const count = result ? result.books.filter((b) => chosen.includes(b.exclusiveShelf)).length : 0;

  return (
    <Dialog open={props.open} title="Import from Goodreads" onClose={close} wide>
      {!result && (
        <>
          <label
            class={`drop${dragging ? ' over' : ''}`}
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              void readFile(e.dataTransfer?.files[0]);
            }}
          >
            <span class="button primary">Choose your Goodreads file</span>
            <span class="note">or drop goodreads_library_export.csv here</span>
            <input
              type="file"
              accept=".csv,text/csv"
              class="visually-hidden"
              onChange={(e) => void readFile((e.currentTarget as HTMLInputElement).files?.[0])}
            />
          </label>
          <details class="howto">
            <summary>How to get your Goodreads export</summary>
            <ol class="steps">
              <li>
                On a computer, open Goodreads, go to <b>My Books</b>, then <b>Import and export</b> under Tools.
              </li>
              <li>
                Choose <b>Export Library</b> and download the file when its link appears. Big libraries can take a few minutes.
              </li>
              <li>Choose that file here. Don't open and re-save it in a spreadsheet first.</li>
            </ol>
          </details>
          <p class="note">Read here in your browser, never uploaded. Reviews and private notes are ignored.</p>
        </>
      )}
      {error && (
        <p class="error" role="alert">
          {error}
        </p>
      )}
      {result && (
        <form
          method="dialog"
          onSubmit={(e) => {
            const covers = (e as SubmitEvent).submitter?.getAttribute('value') === 'covers';
            props.onImport({ result, shelves: chosen, coversOn: covers });
            setResult(null);
          }}
        >
          <fieldset>
            <legend>Which shelves count?</legend>
            {exclusive.map((s) => (
              <label class="check" key={s.name}>
                <input
                  type="checkbox"
                  checked={chosen.includes(s.name)}
                  onChange={(e) => {
                    const on = (e.currentTarget as HTMLInputElement).checked;
                    setChosen((c) => (on ? [...c, s.name] : c.filter((x) => x !== s.name)));
                  }}
                />
                {s.name} <span class="muted">· {s.count}</span>
              </label>
            ))}
          </fieldset>
          {result.spreadsheetEdited && (
            <p class="warn">This file looks like a spreadsheet re-saved it, so some ISBNs or dates may be missing. The original export works best.</p>
          )}
          {result.duplicates > 0 && <p class="note">{result.duplicates} repeated rows were kept once.</p>}
          {props.replacing && <p class="note">Your current ranking is kept. New books join the queue, and books not in this file are marked.</p>}
          <fieldset>
            <legend>Show covers?</legend>
            <p class="note">
              Covers come from Open Library, so each book's title or ISBN is sent there to find its cover. Without covers, nothing leaves this device.
            </p>
          </fieldset>
          <div class="row">
            <button value="covers" class="primary" disabled={!count}>
              Import {count} books with covers
            </button>
            <button value="tiles" disabled={!count}>
              Import without covers
            </button>
          </div>
        </form>
      )}
    </Dialog>
  );
}
