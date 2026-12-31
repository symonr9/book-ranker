# 4. Netlify, on its own origin

_Readers now use it under symonr.com: see [ADR 8](0008-subpath-on-symonr.md)._

**Decision:** Host on Netlify with security headers in `netlify.toml`.

**Why:** A GitHub Pages project site shares the `username.github.io` origin, and so its storage, with every
other Pages site of that user. Netlify gives the app its own origin and real response headers
(CSP with `frame-ancestors`, HSTS, Permissions-Policy), which a meta tag can't set.
