# Rules for AI agents working in this repo

Book Ranker is a static, client-only web app. These rules keep it that way. Read docs/SPEC.md first;
every change traces to a spec line and a test.

## Hard rules
- **No raw HTML.** Never use innerHTML, outerHTML, insertAdjacentHTML or dangerouslySetInnerHTML.
  Titles and authors come from strangers' files. ESLint enforces this; Trusted Types enforce it at run time.
- **Network only in `src/covers/`.** No analytics, error reporting, fonts or CDNs. ESLint bans `fetch` elsewhere.
- **No real reading data** in fixtures, tests, docs or commits. Use public-domain titles and made-up ratings.
- **Never keep `My Review` or `Private Notes`** from an import, not even in memory longer than parsing.
- **No new runtime dependency** without an ADR in docs/ADR explaining why and its gzipped size.
- **src/core stays platform-free.** Ranking, import, backup and types live there with no DOM, storage, network or clock, because a future Expo app will share them (see docs/ADR/0005-shared-core.md). ESLint enforces it. Property tests in tests/property cover the ranking.
- **The saved state is the decision log.** Don't add stored derived state; derive it by replaying.
  A change to the log format needs a migration in src/store/db.ts and a test with an old saved file.

## Before you open a pull request
```
npm run typecheck && npm run lint && npm test && npm run build && npm run size && npm run legacy-scan
```
Use Modern Web Guidance (`npx modern-web-guidance --telemetry=false search "<topic>"`) before writing new UI,
and prefer Baseline features. End commit messages with the AI co-author line when an agent wrote the change.
