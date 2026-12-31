# 7. Keep data with a Home Screen install and backup reminders

## Status
Accepted, Dec 31, 2026.

## Context
Everything lives in the browser's IndexedDB. Browsers may clear a site's data: Safari treats
websites as best-effort storage and may remove data for a site that hasn't been opened in a
while. WebKit says it grants persistent storage "based on heuristics like whether the website is
opened as a Home Screen Web App" ([Updates to Storage Policy](https://webkit.org/?p=14403)).

## Decision
- Ship a web app manifest and icons so Book Ranker can be added to the Home Screen, and request
  `navigator.storage.persist()` for imported libraries and Home Screen launches.
- No service worker: offline use was cut from v1, and a manifest alone is enough to install.
- Add to Home Screen in the More menu explains the steps, and uses Chrome's install prompt where
  the browser offers one. The Home Screen app has its own storage, separate from the Safari tab,
  so the dialog has the reader save a backup first and restore it there.
- A weekly reminder offers a backup when something changed since the last one. Not now waits
  another week. The demo library never shows it.

## Not chosen
- Cloud sync (iCloud, Google Drive, Dropbox): accounts, OAuth and a third party, and data would
  leave the device. Better suited to the Expo app.
- A server with accounts: against the product's promise.

## Consequences
Deleting the Home Screen app, or clearing website data in Settings, still deletes the library;
the backup file is the safety net, and the reminder keeps one recent.
