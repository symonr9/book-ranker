# How this was built with an AI agent

Book Ranker was written by Claude (an AI coding agent) with Symon deciding at each gate. Commits written by the
agent carry a `Co-Authored-By: Claude` line.

## The gates
| Stage | The agent | Symon's gate |
| --- | --- | --- |
| Requirements | Wrote the plan and [SPEC.md](SPEC.md) | Approved the plan, chose hosting and license |
| Independent review | A second agent read the plan cold and sent 12 findings | Chose to apply all of them |
| Design | [ADRs](ADR), [CLAUDE.md](../CLAUDE.md), the [algorithm note](ALGORITHM.md) draft | Reviews decisions, rewrites the algorithm note |
| First slice | Demo, import, ranking, list, with tests first | Tries it on his phone |
| The rest | Share, covers, filters, top N, backup, surprises | |
| Test | Unit, property, jsdom UI tests locally; Playwright, axe and Lighthouse in CI | Checks a real iPhone |
| Review | Bug pass, security review, Modern Web Guidance legacy scan, personal-data scan | Reads the summary |
| Release | Creates the public repo, CI and Netlify | Says yes to go public |

## Traceability
Every requirement in SPEC.md has an id and names the tests that cover it. CI runs typecheck, lint
(including rules that ban HTML sinks and network calls outside `src/covers`), unit and property tests,
Playwright on Chromium, Firefox and WebKit, axe, Lighthouse with minimum scores, a bundle size budget,
`npm audit` and CodeQL.

## A bug the process caught
The property test for the "top 25" goal passed, but the pick-count benchmark showed 2,000 books needing
8,274 picks instead of the expected ~2,500. The cause: a book that lost to #25 was tracked against the top-25
slice only, so when a new book pushed #25 down to #26, every book that had lost to it came back into the
queue. Facts are now checked against the whole list and then capped at #25. Picks for 2,000 books dropped
to 2,410. Correctness tests can't catch this kind of bug; a benchmark with a clear expectation can.

## What the code review caught
A second agent reviewed the code cold and found 10 problems, all fixed with tests: a tap on the demo before saved data loaded could overwrite a returning reader's ranking; a read-only second tab could still clear the database; a book already placed by earlier answers was offered at #1 after a goal change; "Can't decide" placed a book far from the one it was compared with; the first book ranked inside a filter went to the bottom of the full list; Restore replaced everything without asking; re-import kept offering books moved off the read shelf; small tap targets and a menu that stayed open; backup text skipped the control-character cleaning; and the whole list re-rendered on every cover load.

## Guidance used
UI follows Google Chrome's [Modern Web Guidance](https://developer.chrome.com/docs/modern-web-guidance/get-started):
native `<dialog>` and `popover`, `content-visibility` for the long list, one `role="status"` region,
Trusted Types, and Baseline CSS like `light-dark()`. `npm run legacy-scan` runs its checker in CI.
