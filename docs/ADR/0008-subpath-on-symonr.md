# 8. Serve at symonr.com/book-ranker through a Netlify proxy

## Status
Accepted, Dec 31, 2026. Changes the hosting part of ADR 4: Book Ranker still deploys as its own
Netlify site, but readers use it at `https://symonr.com/book-ranker/`.

## Decision
- Symon-site's `netlify.toml` proxies `/book-ranker/*` to
  `https://book-ranker-symonr.netlify.app/book-ranker/:splat`. Both sites are on the same Netlify
  team, which internal rewrites require. Each repo deploys on its own.
- The app is built under `/book-ranker/` (Vite `base`, output in `dist/book-ranker/`), and this
  site redirects `/` there, so the path is the same on both hosts.
- Why not relative URLs and a `/book-ranker` → `/book-ranker/` redirect: Netlify matches redirect
  rules regardless of a trailing slash and "you cannot use a redirect rule to add or remove a
  trailing slash" ([Redirect options](https://docs.netlify.com/manage/routing/redirects/redirect-options/)).
  That rule looped, and without it, relative asset URLs break when the address has no slash.
  Absolute URLs under the folder work either way. `scripts/check-size.mjs` checks every URL in the
  page, CSS and manifest after each build.
- HSTS here drops `includeSubDomains`: served from symonr.com it would bind every subdomain of
  that domain, which isn't this app's decision to make.

## Consequences
- Saved books live in the symonr.com origin. Data doesn't move between origins, so this is the
  address to share. Other code on symonr.com could read this app's storage; both are the same owner.
- The manifest's scope becomes `/book-ranker/`, so a Home Screen install opens there.
- Netlify's docs don't say whether a proxied response keeps this site's headers. Check the first
  deploy preview for this app's Content-Security-Policy; if it is missing, set the same headers for
  `/book-ranker/*` in Symon-site's `netlify.toml`.
