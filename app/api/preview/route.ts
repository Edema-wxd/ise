import { draftMode } from "next/headers";
import { redirect } from "next/navigation";
import { safePath } from "@/lib/preview";
import { getStudioAccess } from "@/lib/studio/session";

/**
 * Opens a page of the site with drafts showing: `/api/preview?path=/collections/beads`.
 *
 * Studio accounts only. With draft mode on, the content readers serve every
 * unpublished draft, so turning it on is the same privilege as opening the
 * studio. A GET because the studio opens it as a link in a new tab; turning
 * preview on for an account that may already see every draft changes nothing
 * it could not see, so a forged request costs nothing.
 */
export async function GET(request: Request) {
  const path = safePath(new URL(request.url).searchParams.get("path"));

  const studio = await getStudioAccess();
  if (!studio.ok) {
    if (studio.reason === "not-allowed") {
      return new Response("This account is not on the studio list.", { status: 403 });
    }
    redirect("/auth/sign-in");
  }

  (await draftMode()).enable();
  redirect(path);
}
