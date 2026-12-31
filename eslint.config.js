import js from '@eslint/js';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  { ignores: ['dist', 'coverage', 'playwright-report', 'test-results'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    languageOptions: { globals: { ...globals.browser, ...globals.node } },
    rules: {
      // Imported titles and authors come from strangers' files. Never render them as HTML.
      'no-restricted-properties': [
        'error',
        { property: 'innerHTML', message: 'Render text with JSX or textContent, never innerHTML.' },
        { property: 'outerHTML', message: 'Render text with JSX or textContent, never outerHTML.' },
        { property: 'insertAdjacentHTML', message: 'Render text with JSX, never HTML strings.' },
        { property: 'sendBeacon', message: 'No beacons: nothing leaves the device but cover lookups.' },
      ],
      'no-restricted-syntax': [
        'error',
        { selector: "JSXAttribute[name.name='dangerouslySetInnerHTML']", message: 'No raw HTML in this app.' },
        { selector: "CallExpression[callee.property.name='write'][callee.object.name='document']", message: 'No document.write.' },
        { selector: "CallExpression[callee.name='eval'], NewExpression[callee.name='Function']", message: 'No eval.' },
      ],
      // fetch() is allowed only in the covers module (see the override below).
      'no-restricted-globals': [
        'error',
        { name: 'fetch', message: 'Only src/covers may use the network.' },
        { name: 'XMLHttpRequest', message: 'Only src/covers may use the network.' },
        { name: 'WebSocket', message: 'Only src/covers may use the network.' },
        { name: 'EventSource', message: 'Only src/covers may use the network.' },
      ],
      'no-control-regex': 'off',
    },
  },
  { files: ['src/covers/**', 'tests/**', 'scripts/**', '*.config.*'], rules: { 'no-restricted-globals': 'off' } },
  {
    // src/core is shared with the future Expo app: plain TypeScript, no DOM, no storage, no network.
    files: ['src/core/**'],
    rules: {
      'no-restricted-imports': ['error', { patterns: [{ group: ['../ui/*', '../store/*', '../covers/*', '../share/*', '../*.css', 'preact', 'preact/*'], message: 'src/core must not depend on the web app.' }] }],
      'no-restricted-globals': [
        'error',
        ...['window', 'document', 'navigator', 'localStorage', 'sessionStorage', 'indexedDB', 'fetch', 'XMLHttpRequest', 'location', 'HTMLElement'].map((name) => ({
          name,
          message: 'src/core runs on web and React Native; keep platform code outside it.',
        })),
      ],
    },
  },
);
