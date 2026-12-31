# 1. Preact, Vite and TypeScript, no framework plugin

**Decision:** Preact 11 with the automatic JSX runtime, built by Vite with no Preact plugin; TypeScript strict.

**Why:** JSX escapes text by default, which removes the main bug class for an app that shows strangers' text.
Preact is about 4 KB, so the whole app ships at 27 KB gzipped. The official Vite plugin pulled in a
prerender dependency with open advisories; Vite handles JSX from tsconfig, so the plugin isn't needed.
Next.js was rejected: it is built for servers, and this app has none.

**Runtime dependencies:** preact, papaparse (CSV parsing that handles quoted line breaks), valibot
(backup validation, smaller than zod).
