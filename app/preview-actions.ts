"use server";

import { draftMode } from "next/headers";
import { redirect } from "next/navigation";
import { safePath } from "@/lib/preview";

/* Turning preview off needs no access check: it only takes privilege away. */

/** Leaves preview and shows the same page as visitors see it. */
export async function exitPreview(form: FormData) {
  (await draftMode()).disable();
  redirect(safePath(form.get("path")));
}

/** Leaves preview without navigating. Called on sign-out, so drafts stop
 *  showing in a browser that is no longer signed in to the studio. */
export async function endPreview() {
  (await draftMode()).disable();
}
