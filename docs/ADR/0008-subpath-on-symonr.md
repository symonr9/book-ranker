# 8. Serve at symonr.com/book-ranker through a Netlify proxy

## Status
Accepted, Dec 31, 2026. Changes the hosting part of ADR 4: Book Ranker still deploys as its own
Netlify site, but readers use it at `https://symonr.com/book-ranker/`.

## Decision
- Symon-site's `netlify.toml` redirects `/book-ranker` to `/book-ranker/` and proxies
  `/book-ranker/*` to this site's `.netlify.app` address. Both sites are on the same Netlify team,
  which internal rewrites require. Each repo deploys on its own.
- Every URL in the build stays relative (Vite `base: './'`), checked after each build by
  `scripts/check-size.mjs`, so the same build works at a site root and under the path.
- HSTS here drops `includeSubDomains`: served from symonr.com it would bind every subdomain of
  that domain, which isn't this app's decision to make.

## Consequences
- Saved books live in the symonr.com origin. Data doesn't move between origins, so this is the
  address to share. Other code on symonr.com could read this app's storage; both are the same owner.
- The manifest's scope becomes `/book-ranker/`, so a Home Screen install opens there.
- Netlify's docs don't say whether a proxied response keeps this site's headers. Check the first
  deploy preview for this app's Content-Security-Policy; if it is missing, set the same headers for
  `/book-ranker/*` in Symon-site's `netlify.toml`.
