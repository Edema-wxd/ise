import { getSql } from "@/lib/db";
import { listInquiries, parseFilter, toCsv } from "@/lib/studio/inquiries";
import { getStudioAccess } from "@/lib/studio/session";

/**
 * The inbox as a CSV file, for whatever filter the page is showing:
 * /studio/inbox/export?status=all&kind=commission.
 *
 * Studio accounts only. proxy.ts redirects a request with no session cookie,
 * but that is not authorization; this checks again.
 */
export async function GET(request: Request) {
  const studio = await getStudioAccess();
  if (!studio.ok) return new Response("Sign in with a studio account first.", { status: 403 });
  const sql = getSql();
  if (!sql) return new Response("The database is not configured.", { status: 503 });

  const query = Object.fromEntries(new URL(request.url).searchParams);
  const inquiries = await listInquiries(sql, parseFilter(query), null);
  const day = new Date().toISOString().slice(0, 10);

  return new Response(toCsv(inquiries), {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="ise-inquiries-${day}.csv"`,
      "cache-control": "private, no-store",
    },
  });
}
