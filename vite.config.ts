import { defineConfig } from 'vitest/config';

// Preact via the automatic JSX runtime (see tsconfig "jsxImportSource").
// No framework plugin: fewer dependencies, smaller supply chain.
export default defineConfig({
  // Relative asset paths, so the build works from any folder or host.
  base: './',
  resolve: {
    alias: { react: 'preact/compat', 'react-dom': 'preact/compat' },
  },
  build: {
    target: 'es2022',
    sourcemap: true,
    // The Content-Security-Policy forbids inline scripts, so never inline assets as scripts.
    modulePreload: { polyfill: false },
  },
  test: {
    include: ['tests/unit/**/*.test.ts', 'tests/property/**/*.test.ts', 'tests/ui/**/*.test.tsx'],
    environment: 'node',
    coverage: { include: ['src/rank/**', 'src/import/**'] },
  },
});
