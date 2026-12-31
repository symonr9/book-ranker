import { Dialog } from './Dialog';

/** The Chrome and Android install prompt, kept from the beforeinstallprompt event. */
export interface InstallPrompt extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export const isStandalone = () =>
  matchMedia?.('(display-mode: standalone)').matches === true || (navigator as Navigator & { standalone?: boolean }).standalone === true;

export const isIOS = () => /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

/**
 * Why and how to add Book Ranker to the Home Screen. Safari may clear saved data for a website
 * that isn't opened for a while; a Home Screen web app keeps its data like an app. The Home Screen
 * copy has its own storage, separate from the Safari tab, so the books move over with a backup.
 */
export function InstallDialog(props: { open: boolean; onClose: () => void; onBackup: () => void; prompt: InstallPrompt | null; onInstalled: () => void }) {
  const ios = isIOS();
  return (
    <Dialog open={props.open} title="Add to Home Screen" onClose={props.onClose}>
      <p>
        Browsers can clear a website's saved data, and Safari may do it when you haven't opened a site in a while. Book Ranker on your Home Screen
        keeps its data like an app, and opens full screen.
      </p>
      <ol class="steps">
        <li>
          Save a backup file, because the Home Screen app starts with its own empty library.{' '}
          <button type="button" class="link" onClick={props.onBackup}>
            Save a backup
          </button>
        </li>
        {props.prompt ? (
          <li>
            <button
              type="button"
              class="primary"
              onClick={async () => {
                await props.prompt!.prompt();
                if ((await props.prompt!.userChoice).outcome === 'accepted') props.onInstalled();
              }}
            >
              Install Book Ranker
            </button>
          </li>
        ) : ios ? (
          <li>
            In Safari, tap <b>Share</b>, then <b>Add to Home Screen</b>. Leave <b>Open as Web App</b> on.
          </li>
        ) : (
          <li>
            Open your browser's menu and choose <b>Install app</b> or <b>Add to Home screen</b>.
          </li>
        )}
        <li>
          Open Book Ranker from your Home Screen, then choose <b>Restore from backup</b> in the menu.
        </li>
      </ol>
      <p class="note">Deleting the Home Screen app, or clearing website data in Settings, still deletes the books. Keep a recent backup in Files.</p>
    </Dialog>
  );
}
