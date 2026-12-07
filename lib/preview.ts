/*
  Draft preview: shared by the route that turns it on, the bar that turns it
  off, and the studio links that open it.

  Preview is Next's draft mode. With its cookie set, the content readers in
  lib/content.ts serve every entry's draft instead of its published version,
  on the real page URLs. That makes the cookie a key to unpublished work, so
  it is only ever set behind the studio check (app/api/preview/route.ts).
  The cookie's value is regenerated on every build, so it cannot be guessed,
  and a preview ends at the next deploy.
*/

/** The studio link that opens `path` with drafts showing. */
export function previewHref(path: string): string {
  return `/api/preview?path=${encodeURIComponent(path)}`;
}

/**
 * The path to send someone to, or "/" when the value is not a plain path on
 * this site. Guards both preview redirects against being pointed off-site:
 * "//evil.example" and "/\evil.example" are both read by browsers as another
 * host.
 */
export function safePath(value: unknown): string {
  if (typeof value !== "string") return "/";
  if (!value.startsWith("/") || value.startsWith("//") || value.includes("\\")) return "/";
  if (/[\s\u0000-\u001f]/.test(value)) return "/";
  return value;
}
