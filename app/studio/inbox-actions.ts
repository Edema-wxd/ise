"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { studioContext } from "@/lib/studio/access";
import { isStatus, NOTES_MAX } from "@/lib/studio/inquiries";

/*
  The inbox's writes. Each is a public POST endpoint whatever page rendered
  it, so each re-checks studio access before touching a row, the same as
  the content actions.
*/

function inquiryId(form: FormData): string | null {
  const id = String(form.get("id") ?? "");
  return /^\d{1,18}$/.test(id) ? id : null;
}

export async function setInquiryStatus(form: FormData) {
  const ctx = await studioContext();
  if (!ctx) redirect("/auth/sign-in");
  const id = inquiryId(form);
  const status = form.get("status");
  if (!id || !isStatus(status)) return;

  await ctx.sql`update inquiries set status = ${status}, updated_at = now() where id = ${id}`;
  refresh();
}

export async function saveInquiryNotes(form: FormData) {
  const ctx = await studioContext();
  if (!ctx) redirect("/auth/sign-in");
  const id = inquiryId(form);
  if (!id) return;
  const notes = String(form.get("notes") ?? "").trim().slice(0, NOTES_MAX);

  await ctx.sql`update inquiries set notes = ${notes}, updated_at = now() where id = ${id}`;
  refresh();
}

/** Deleted outright, not soft: an inquiry is someone's name, email and
 *  message, and when the studio is done with it, it should go. Archive is
 *  the reversible option. */
export async function deleteInquiry(form: FormData) {
  const ctx = await studioContext();
  if (!ctx) redirect("/auth/sign-in");
  const id = inquiryId(form);
  if (!id) return;

  await ctx.sql`delete from inquiries where id = ${id}`;
  refresh();
}
