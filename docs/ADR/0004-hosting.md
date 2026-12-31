# 4. Netlify, on its own origin

**Decision:** Host on Netlify with security headers in `netlify.toml`.

**Why:** A GitHub Pages project site shares the `username.github.io` origin, and so its storage, with every
other Pages site of that user. Netlify gives the app its own origin and real response headers
(CSP with `frame-ancestors`, HSTS, Permissions-Policy), which a meta tag can't set.
