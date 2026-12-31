# Book Ranker

Rank every book you've read, two at a time, from your Goodreads export. It runs entirely in your browser:
no account, no server, no tracking.

**[Try it with the demo library →](https://symonr.com/book-ranker/)**

<!-- A short GIF of head to head and the share picture goes here at release. -->

- **Head to head:** pick the book you liked more until each new book finds its exact spot.
- **Smart about effort:** your star ratings narrow each search, and a "top 25" goal ranks 2,000 books in about 2,400 picks instead of 19,000.
- **Your shelves as filters:** rank within a shelf or a star rating; it's still one ranking underneath.
- **Ratings by category and notes:** open a book's menu to rate its writing, story or ideas, characters, pacing and impact, and keep a private note.
- **Share:** a top 10 or top 25 picture with covers, ready for the share sheet.
- **Surprises:** the books you ranked far above or below their stars.
- **Private by design:** your file is read in the browser and never uploaded. Covers are optional.
- **Keeps your data:** add it to your Home Screen so Safari keeps your books, with a weekly reminder to save a backup file.

## How it works

```mermaid
flowchart LR
  CSV[Goodreads CSV] -->|parse, validate, drop reviews| Import
  Import --> Books[(Books)]
  UI[Head to head / Pick a spot] -->|answers| Log[(Decision log)]
  Books --> Replay
  Log --> Replay[Replay: pure functions]
  Replay --> Ranking --> UI
  Ranking --> Share[Share picture]
  Books -. optional .-> Covers[Open Library covers]
  Books & Log --> IDB[(IndexedDB, this device only)]
  Details[Notes and category ratings] --> IDB
```

The only thing saved is your books and an append-only log of answers. The ranking is worked out by replaying
the log, which makes Undo exact and backups trivial. The search itself is binary insertion with your star
ratings as a prior: see [docs/ALGORITHM.md](docs/ALGORITHM.md).

```mermaid
xychart-beta
  title "Picks to rank 2,000 books"
  x-axis ["Plain binary insertion", "With star prior", "Top 25 goal"]
  y-axis "Picks" 0 --> 20000
  bar [19185, 17671, 2410]
```

## Roadmap
An Expo app for iPhone and Android is next. The ranking, import and backup logic in `src/core` is
platform-free (lint enforces it), so both apps will share it: see [ADR 5](docs/ADR/0005-shared-core.md).

## Numbers
- **33 KB** of JavaScript gzipped (budget 100 KB, checked in CI).
- Lighthouse performance, accessibility and best practices: 95+ required in CI.
- 46 unit, property and UI tests, plus 6 Playwright tests that run on Chromium, Firefox, WebKit and a phone size, with axe.

## Run it
```sh
npm ci          # Node 22+
npm run dev     # http://localhost:5173/book-ranker/
npm test        # unit + property tests
npm run test:e2e
```

## Docs
- [SPEC.md](docs/SPEC.md): every requirement and edge case, each traced to tests
- [ALGORITHM.md](docs/ALGORITHM.md): why binary insertion, the star prior and the decision log
- [AI-WORKFLOW.md](docs/AI-WORKFLOW.md): how this was built with an AI agent, and the gates
- [ADR](docs/ADR): decisions on stack, storage, covers, hosting, the shared core and the design
- [SECURITY.md](SECURITY.md) and [PRIVACY.md](PRIVACY.md)

## Credits
Made by Symon. Covers from [Open Library](https://openlibrary.org). Book Ranker reads a Goodreads export file
and isn't affiliated with Goodreads. MIT license.
