/*
  What the studio uploader accepts. Shared by the upload route (which
  enforces it) and the uploader (which refuses a file before sending it, so
  the message can say why). No server imports: this module ships to the
  browser.
*/

export const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;

/** Matches the route's `maxFileSize`. */
export const PHOTO_MAX_BYTES = 16 * 1024 * 1024;

/** Matches the route's `maxFileCount`. */
export const PHOTO_MAX_FILES = 40;

/** Why a file will be refused, or null if it can go. */
export function photoProblem(file: File): string | null {
  if (!(PHOTO_TYPES as readonly string[]).includes(file.type)) {
    return /\.hei[cf]$/i.test(file.name) || /hei[cf]/.test(file.type)
      ? `${file.name} is HEIC, which most browsers cannot show. Export it as JPEG first.`
      : `${file.name} is not a JPEG, PNG or WebP photo.`;
  }
  if (file.size > PHOTO_MAX_BYTES) {
    return `${file.name} is over 16 MB. Export it at around 2500px on the long edge.`;
  }
  return null;
}

/** A starting name from a file name: "wide-cuff_02.jpg" -> "Wide cuff 02". */
export function nameFromFile(fileName: string): string {
  const base = fileName
    .replace(/\.[^.]+$/, "")
    .replace(/[-_]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return base ? base[0].toUpperCase() + base.slice(1) : "";
}
