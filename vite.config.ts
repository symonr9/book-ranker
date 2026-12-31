import { defineConfig } from 'vitest/config';

// Preact via the automatic JSX runtime (see tsconfig "jsxImportSource").
// No framework plugin: fewer dependencies, smaller supply chain.
export default defineConfig({
  // Served at symonr.com/book-ranker/ (through a proxy) and at /book-ranker/ on its own Netlify
  // site. Absolute paths under that folder keep assets loading when the address has no trailing
  // slash, which Netlify can't add (see docs/ADR/0008-subpath-on-symonr.md).
  base: '/book-ranker/',
  resolve: {
    alias: { react: 'preact/compat', 'react-dom': 'preact/compat' },
  },
  build: {
    target: 'es2022',
    outDir: 'dist/book-ranker',
    emptyOutDir: true,
    sourcemap: true,
    // The Content-Security-Policy forbids inline scripts, so never inline assets as scripts.
    modulePreload: { polyfill: false },
  },
  test: {
    include: ['tests/unit/**/*.test.ts', 'tests/property/**/*.test.ts', 'tests/ui/**/*.test.tsx'],
    environment: 'node',
    coverage: { include: ['src/core/**'] },
  },
});
