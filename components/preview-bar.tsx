import { draftMode } from "next/headers";
import { PreviewBarControls } from "./preview-bar-controls";

/**
 * The strip across the top of every page while a studio account is
 * previewing drafts, so a draft is never mistaken for the live site.
 *
 * A `use cache` scope, which is the one place `draftMode()` can be read
 * without making the page dynamic: for visitors it renders nothing and stays
 * part of the static page; with draft mode on, cached scopes re-run on every
 * request, so it shows.
 */
export async function PreviewBar() {
  "use cache";
  const { isEnabled } = await draftMode();
  return isEnabled ? <PreviewBarControls /> : null;
}
