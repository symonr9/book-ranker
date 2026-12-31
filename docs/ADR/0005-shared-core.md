# 5. A shared core for the web app now and an Expo app later

**Decision:** Ship the web app first. Keep ranking, import, backup validation, types and the demo library in
`src/core`, with no DOM, storage, network or Preact. ESLint enforces this. When the Expo app starts, the repo
becomes a workspace:

```
packages/core/   <- src/core, unchanged, with its tests
apps/web/        <- the rest of src, this Preact app
apps/mobile/     <- Expo app: React Native screens, expo-sqlite store, document picker, share sheet
```

**Why:** About half the code is logic that both apps need, and it already has the property tests. Keeping it
platform-free now makes the move a folder rename instead of a rewrite. The web app stays the link
recruiters can click; the phone app follows with the Expo release pack from the ai-sdlc toolkit
(person-started builds and submissions, preflight checks, release records, device testing).

**Platform pieces each app supplies:** a `Store` (IndexedDB on web, SQLite on phone), a file picker,
cover loading (the phone needs no CORS workaround), and the share picture (canvas on web, a captured view
on phone).
