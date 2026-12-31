# How Book Ranker ranks

> Draft by the AI agent. Symon rewrites this in his own words.

## The problem
Ranking n books means finding one order out of n! possible ones. Each head-to-head answer is one bit of
information, so any method needs at least log2(n!) answers in the worst case: about 525 for 100 books,
3,767 for 500 and 19,053 for 2,000.

## Why binary insertion
Books arrive one at a time (first from the import, later from re-imports), so the ranking is built by
**insertion**: each new book is placed into the list that already exists with a binary search. That needs
about log2(k) answers for the k-th book, which adds up to close to log2(n!), the floor above.
It also means the list is useful from the first answer, a re-import only adds work for new books, and a
reader can stop at any time with a valid ranking. Merge sort uses about the same number of comparisons but
has nothing to show until it finishes.

## Facts, not positions
An answer is stored as a fact against a book id: "A beat B". The search range for a pending book is worked
out from its facts each time ([src/rank/search.ts](../src/core/rank/search.ts)), so facts stay true when the
reader changes filter or other books are placed in between. If the reader contradicts an earlier answer,
the newer one wins.

## Star ratings as a prior
Readers usually rank a 5-star book above a 3-star one. So the search starts inside the band of books with
the same rating, then checks one neighbour on each side of the band. If the reader's ranking follows their
stars, a book needs about log2(band) + 1 answers instead of log2(n). When it doesn't, the search falls back
to plain binary search, so the answer is always exact.

## Top N
With a goal of a top 10 or top 25, a new book first meets the book at #N. Most books lose that one match and
skip ahead after a single pick. A book that loses is "below the top N"; its facts are kept, so ranking the
rest later starts where it left off.

## Can't decide
Places the book right next to the book it was being compared with. It's logged as a placement, so Undo takes it back.

## Filters
There is one ranking. Inside a filter, a new book is compared only with books in that filter and placed just above the book it beat in the full list. The first book in an empty filter goes above the first ranked book with a lower star rating, so filtered ranking never pushes books to the bottom.

## Pick counts
Simulated with a reader whose ranking follows their stars 80% of the time (`npm run bench:picks`,
[pick-counts.json](pick-counts.json)):

| Books | Plain binary insertion | With star prior | Top 25 goal | Theoretical floor |
| --- | --- | --- | --- | --- |
| 100 | 533 | 421 | 190 | 525 |
| 500 | 3,806 | 3,331 | 755 | 3,767 |
| 2,000 | 19,185 | 17,671 | 2,410 | 19,053 |

The star prior can beat the floor because it uses information the floor doesn't count: the stars.

## The decision log
The saved state is only the books and an append-only log of answers. The ranking is derived by replaying it
([src/rank/replay.ts](../src/core/rank/replay.ts)). That makes Undo exact (drop the last answer), backups trivial
(the log is the backup), migrations simple, and any bug report replayable. Property tests
([tests/property/rank.test.ts](../tests/property/rank.test.ts)) check that answers from a fixed order give that
order, that any log keeps every book in exactly one place, and that Undo is an exact inverse.
