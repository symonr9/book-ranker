/**
 * Weekly backup reminders. A browser can clear a site's saved data (Safari may for a site not
 * opened in a while), so after a week of changes without a backup, Book Ranker offers one.
 */
export interface BackupInfo {
  /** When the reader last saved a backup file. */
  last?: number;
  /** When they last tapped Not now. */
  snoozed?: number;
  /** When there was first something worth backing up (the first import). */
  since?: number;
  /** True when something changed after the last backup. */
  dirty?: boolean;
}

export const WEEK = 7 * 24 * 60 * 60 * 1000;

export function backupDue(info: BackupInfo, imported: boolean, now: number): boolean {
  if (!imported || !info.dirty) return false;
  const from = Math.max(info.last ?? info.since ?? now, info.snoozed ?? 0);
  return now - from >= WEEK;
}
