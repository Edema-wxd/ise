"use server";

import { redirect } from "next/navigation";
import { studioContext } from "@/lib/studio/access";
import { findUnusedPhotos, getUploadApi } from "@/lib/studio/photo-store";

/**
 * Removes every photo the Photos page lists as unused.
 *
 * Works the list out again here rather than trusting the page: a photo the
 * page showed as unused may have been put back into a draft since, and a
 * public POST endpoint must not delete whatever keys it is sent.
 */
export async function removeUnusedPhotos() {
  const ctx = await studioContext();
  if (!ctx) redirect("/auth/sign-in");
  const api = getUploadApi();
  if (!api) redirect("/studio/photos");

  const { unused } = await findUnusedPhotos(ctx.sql, api);
  let removed = 0;
  if (unused.length > 0) {
    const result = await api.deleteFiles(unused.map((file) => file.key));
    removed = result.deletedCount;
    console.log(`photos: ${ctx.actor} removed ${removed} unused file(s)`);
  }
  redirect(`/studio/photos?removed=${removed}`);
}
