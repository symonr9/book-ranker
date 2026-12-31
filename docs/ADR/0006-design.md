# 6. Sage design with a bundled Figtree font

**Decision:** One soft design, "Sage": soft white and sage green (dark: deep green-grey), rounded corners,
gentle shadows, a light head-to-head panel, and Figtree for all text. The tokens live in `src/theme.css`.

**Why:** Symon compared six options in the preview and chose Sage for being calm and easy to read. Figtree is
legible at small sizes and ships as one 19 KB variable font file (latin only; other scripts fall back to system
fonts). It is bundled under the SIL Open Font License, so no request goes to a font service and the CSP keeps
`font-src 'self'`. The share picture reads the same colours and font from the page.
