# 2. Store a decision log, derive the ranking

**Decision:** The saved state is the books plus an append-only log of answers (`cmp`, `place`, `later`,
`out`, `back`). The ranking is derived by replaying the log; new answers are applied incrementally in memory.

**Why:** Undo is exact, a backup is the log, migrations replay old logs, and bugs can be reproduced from a
log. The prototype saved 50 full snapshots for undo, which would pass browser storage limits at ~5,000 books.

**Cost:** Replay is O(log length) on load and undo; for 60,000 entries it takes milliseconds.
