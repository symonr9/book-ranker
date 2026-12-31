# Book Ranker spec

Each line has an id. Tests name the ids they cover, so a change in behavior shows up as a failing test.
Status: **v1**.

## Product
- **P1** Opens on a demo library of public-domain classics with sample ratings, 12 already ranked. (ui/app.test, e2e)
- **P2** Imports a Goodreads CSV export by file picker or drag and drop. (unit/import, e2e)
- **P3** Counts only the `read` exclusive shelf by default; other exclusive shelves (currently-reading, did-not-finish, custom) are listed to turn on. (unit/import, e2e)
- **P4** Ranks by picking a spot (the default) or head to head (binary insertion), with a compact sticky panel; Undo, Later, Can't decide (next to the book it was compared with), Leave out, Put back, Move; Restore asks first. (property/rank, unit/session, ui/app.test)
- **P5** Star ratings narrow the head-to-head search; answers always decide the final position. (property/rank)
- **P6** "My top 10/25" goal: a book first meets the book at #N; losing skips it until the goal is off. (property/rank)
- **P7** Year rankings (All time, 2026, 2025…) from Date Read or a year-named shelf, combined with filters by the reader's own shelves and by star rating; each book shows its shelves as tags. One global ranking; inside a filter a book is compared only with books in the filter. (property/rank)
- **P8** Shares top 10 or 25 as a PNG: preview first, then the share sheet on a fresh tap, or a download. (e2e)
- **P9** Re-import keeps the ranking, adds new books to the queue, matches edition switches by ISBN or title and author, marks vanished ranked books and drops vanished unranked ones. (unit/merge-backup, unit/session)
- **P10** Backup and restore as a JSON file; Clear everything. (unit/merge-backup)
- **P11** Surprises: books ranked at least a fifth of the list (3+ places) from their stars' position. (unit/merge-backup)
- **P12** Covers from Open Library, asked once at import, with title tiles as fallback. (ui, manual)
- **P13** Tapping a book starts a move; its menu button opens its card: five optional category ratings (Writing, Story or ideas, Characters, Pacing, Impact), a private note (2,000 characters, line breaks kept) and Move. Kept beside the log, so they never change the ranking or Undo; carried through re-imports and backups (backup v2; v1 files still restore). (unit/details, ui/app.test)
- **P14** Installable web app (manifest, icons, no service worker) so Safari keeps the data of a Home Screen app; persistent storage is requested; a weekly reminder offers a backup when something changed since the last one. (unit/details, manual on iPhone)
- **P15** Shelf and star filters fold behind an icon button; the year chips stay in view. (ui/app.test)

## Limits and edge cases
- **E1** Files over 20 MB or 20,000 rows are refused before parsing all of them. (unit/import)
- **E2** BOM, CRLF, quoted line breaks, `="…"` ISBNs, ISBN checksums, spreadsheet-mangled ISBNs and dates. (unit/import)
- **E3** Missing columns name what was expected; empty files say so. (unit/import)
- **E4** Duplicate Book Ids are kept once; books without an id get a stable hash id. (unit/import)
- **E5** Control and bidi-override characters are removed from imported text. (unit/import)
- **E6** Any log, even hand-edited, leaves every book in exactly one of ranked, queue, left out. (property/rank)
- **E7** Two tabs: one holds a Web Lock and writes; others are read-only with a notice. (manual)
- **E8** Storage failure (private mode, full disk) shows a warning and offers a backup file. (manual)
- **E9** Long, Chinese/Japanese and right-to-left titles wrap correctly in the share picture. (unit/merge-backup)
- **E10** 5,000 books stay responsive; the list renders off-screen rows lazily. (e2e)

## Security
- **S1** No HTML sinks: lint bans innerHTML and friends; CSP `require-trusted-types-for 'script'` with `trusted-types 'none'`. (lint, ui/app.test)
- **S2** Backup files are validated with valibot; ids are restricted to `[\w:.-]{1,40}`. (unit/merge-backup)
- **S3** Network only in `src/covers`; no referrer; credentials omitted. (lint)
- **S4** CSP, Referrer-Policy, Permissions-Policy, nosniff, COOP and HSTS sent by Netlify (`netlify.toml`).
- **S5** Goodreads reviews and private notes are never imported. The reader's own Book Ranker notes are cleaned of control and bidi characters, and backup details are a list of `{ id, … }` kept in a Map, so no id can become an object property such as `__proto__`. (unit/import, unit/details)

- **S6** `src/core` has no DOM, storage, network or Preact, so the future Expo app can share it. (lint)

## Quality targets
- **Q1** Under 100 KB of JavaScript gzipped (`npm run size`). Now 33 KB.
- **Q2** Lighthouse 95+ for performance, accessibility and best practices (CI).
- **Q3** axe finds no WCAG 2.2 AA violations on the main screen and the import dialog (e2e).
- **Q4** Targets of at least 32 px (WCAG 2.2 AA asks for 24), keyboard use (← → pick), the Sage design in light and dark (ADR 6), reduced motion, forced colors.
- **E11** Nothing is accepted until saved data has loaded, so a tap on the demo can't overwrite a returning reader's ranking. (manual)
- **E12** A read-only tab can't import, restore, clear or change covers. (manual)
