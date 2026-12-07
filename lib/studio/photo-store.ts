import { UTApi } from "uploadthing/server";
import type { getSql } from "@/lib/db";
import { HISTORY_DAYS, referencedKeys, unusedFiles, type StoredFile } from "./photo-cleanup";

/*
  The I/O half of the photo cleanup: reads UploadThing's file list and every
  place the site stores a photo URL. Server only. Callers check studio
  access first.
*/

type Sql = NonNullable<ReturnType<typeof getSql>>;

/** UploadThing reads UPLOADTHING_TOKEN itself; null without it. */
export function getUploadApi(): UTApi | null {
  return process.env.UPLOADTHING_TOKEN ? new UTApi() : null;
}

/** Stops a runaway loop if the API ever keeps saying there is more. */
const MAX_FILES = 10_000;

async function listAllFiles(api: UTApi): Promise<StoredFile[]> {
  const files: StoredFile[] = [];
  for (let offset = 0; offset < MAX_FILES; ) {
    const page = await api.listFiles({ limit: 500, offset });
    files.push(...page.files);
    if (!page.hasMore || page.files.length === 0) break;
    offset += page.files.length;
  }
  return files;
}

async function usedKeys(sql: Sql): Promise<Set<string>> {
  const rows = await sql`
    select draft::text as a, published::text as b from content_entries
    union all
    select draft::text, published::text from settings
    union all
    select payload::text, null from content_revisions
     where created_at > now() - make_interval(days => ${HISTORY_DAYS})
  `;
  return referencedKeys(rows.flatMap((row) => [(row as { a: string | null }).a, (row as { b: string | null }).b]));
}

export async function findUnusedPhotos(sql: Sql, api: UTApi) {
  const [files, used] = await Promise.all([listAllFiles(api), usedKeys(sql)]);
  return { total: files.length, unused: unusedFiles(files, used, Date.now()) };
}
