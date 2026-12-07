/*
  Finding photos on UploadThing that nothing on the site uses any more.

  Removing a photo from an entry only takes it out of the draft; the file
  stays on UploadThing. This works out which files nothing points at, so the
  studio can clear them. Pure logic, no I/O: the Photos page gathers the
  text and the file list and hands them here.

  A file counts as in use when its key appears in any of:
  - a draft or live version of any entry, deleted entries included, since
    they can be restored
  - any setting, draft or live
  - a history version from the last HISTORY_DAYS, since those can be loaded
    back into a draft

  and a file uploaded in the last GRACE_HOURS is never offered, because it
  may be sitting in an editor that has not been saved yet.

  History older than that is not protected. Loading one of those versions
  back after a cleanup shows the pattern in place of a removed photo; the
  Photos page says so before anything is removed.
*/

export const HISTORY_DAYS = 90;
export const GRACE_HOURS = 24;

/* Both URL shapes UploadThing serves a file at: the app's own subdomain,
   and the older shared host. The key is the last path segment. */
const FILE_URL = /https:\/\/(?:[a-z0-9]+\.ufs\.sh|utfs\.io)\/f\/([A-Za-z0-9._-]+)/g;

/** Every UploadThing file key mentioned anywhere in these texts. */
export function referencedKeys(texts: (string | null | undefined)[]): Set<string> {
  const keys = new Set<string>();
  for (const text of texts) {
    if (!text) continue;
    for (const match of text.matchAll(FILE_URL)) keys.add(match[1]);
  }
  return keys;
}

export type StoredFile = {
  key: string;
  name: string;
  size: number;
  status: string;
  /** Milliseconds since the epoch, as UploadThing reports it. */
  uploadedAt: number;
};

/** Files that are uploaded, unused, and older than the grace period. */
export function unusedFiles(files: readonly StoredFile[], used: Set<string>, now: number): StoredFile[] {
  const cutoff = now - GRACE_HOURS * 60 * 60 * 1000;
  return files.filter((file) => file.status === "Uploaded" && !used.has(file.key) && file.uploadedAt < cutoff);
}

/** "3.4 MB", for the page. */
export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const units = ["KB", "MB", "GB"];
  let value = bytes / 1024;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit++;
  }
  return `${value.toFixed(value < 10 ? 1 : 0)} ${units[unit]}`;
}
