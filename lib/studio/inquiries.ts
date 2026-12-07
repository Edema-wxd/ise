import type { getSql } from "@/lib/db";

/*
  The custom-orders inbox, read and worked from the studio.

  Server-only: callers check studio access first. The Neon Function in
  functions/inquiries.ts still runs the hourly digest against the same
  table; it reads only `notified_at`, which nothing here touches.
*/

type Sql = NonNullable<ReturnType<typeof getSql>>;

export const STATUSES = ["new", "read", "replied", "archived"] as const;
export type Status = (typeof STATUSES)[number];

export const INQUIRY_KINDS = ["commission", "general"] as const;
export type InquiryKind = (typeof INQUIRY_KINDS)[number];

export const STATUS_LABELS: Record<Status, string> = {
  new: "New",
  read: "Read",
  replied: "Replied",
  archived: "Archived",
};

export const NOTES_MAX = 4000;

export type Inquiry = {
  id: string;
  kind: InquiryKind;
  name: string;
  email: string;
  message: string;
  createdAt: string;
  status: Status;
  notes: string;
  updatedAt: string | null;
};

/** Which inquiries to show. "open" is everything not archived: the default. */
export type Filter = { status: Status | "open" | "all"; kind: InquiryKind | "all" };

export function isStatus(value: unknown): value is Status {
  return typeof value === "string" && (STATUSES as readonly string[]).includes(value);
}

function isKind(value: unknown): value is InquiryKind {
  return typeof value === "string" && (INQUIRY_KINDS as readonly string[]).includes(value);
}

/** Reads the filter from the page's query string; anything unknown is the default. */
export function parseFilter(query: Record<string, string | string[] | undefined>): Filter {
  const status = query.status;
  const kind = query.kind;
  return {
    status: isStatus(status) || status === "all" ? status : "open",
    kind: isKind(kind) ? kind : "all",
  };
}

/** The query string for a filter, leaving defaults out so links stay short. */
export function filterQuery(filter: Filter): string {
  const params = new URLSearchParams();
  if (filter.status !== "open") params.set("status", filter.status);
  if (filter.kind !== "all") params.set("kind", filter.kind);
  const query = params.toString();
  return query ? `?${query}` : "";
}

/** Postgres's code for a column that does not exist: db/004 has not run. */
export function isMissingMigration(error: unknown): boolean {
  return typeof error === "object" && error !== null && (error as { code?: string }).code === "42703";
}

/** A cap rather than pages: the form takes a handful a week. The page says
 *  when it is reached, and the CSV export has no cap. */
export const LIST_LIMIT = 200;

export async function listInquiries(sql: Sql, filter: Filter, limit: number | null = LIST_LIMIT): Promise<Inquiry[]> {
  const rows = await sql`
    select id::text, kind, name, email, message, created_at, status, notes, updated_at
    from inquiries
    where (${filter.status} = 'all'
           or (${filter.status} = 'open' and status <> 'archived')
           or status = ${filter.status})
      and (${filter.kind} = 'all' or kind = ${filter.kind})
    order by created_at desc
    limit ${limit ?? 100000}
  `;
  return rows.map((row) => {
    const r = row as Record<string, unknown>;
    return {
      id: String(r.id),
      kind: r.kind as InquiryKind,
      name: String(r.name),
      email: String(r.email),
      message: String(r.message),
      createdAt: new Date(r.created_at as string).toISOString(),
      status: r.status as Status,
      notes: String(r.notes ?? ""),
      updatedAt: r.updated_at ? new Date(r.updated_at as string).toISOString() : null,
    };
  });
}

/** How many inquiries are in each status, for the filter labels. */
export async function countByStatus(sql: Sql): Promise<Record<Status, number>> {
  const rows = await sql`select status, count(*)::int as n from inquiries group by status`;
  const counts: Record<Status, number> = { new: 0, read: 0, replied: 0, archived: 0 };
  for (const row of rows) {
    const { status, n } = row as { status: string; n: number };
    if (isStatus(status)) counts[status] = n;
  }
  return counts;
}

/** New inquiries, for the studio nav. Null when it cannot be counted (no
 *  database, or db/004 not applied), so the nav just leaves the number off. */
export async function unreadCount(sql: Sql | null): Promise<number | null> {
  if (!sql) return null;
  try {
    const rows = await sql`select count(*)::int as n from inquiries where status = 'new'`;
    return (rows[0] as { n: number }).n;
  } catch (error) {
    if (!isMissingMigration(error)) console.error("unreadCount: query failed", error);
    return null;
  }
}

/**
 * One CSV cell. Quoted always, quotes doubled. A cell that a spreadsheet
 * would run as a formula (=, +, -, @, tab, return) is prefixed with an
 * apostrophe: these fields are typed by strangers on a public form.
 */
function cell(value: string): string {
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function toCsv(inquiries: Inquiry[]): string {
  const header = ["id", "received", "kind", "status", "name", "email", "message", "notes"];
  const lines = inquiries.map((i) =>
    [i.id, i.createdAt, i.kind, i.status, i.name, i.email, i.message, i.notes].map(cell).join(","),
  );
  // CRLF and a byte-order mark, so Excel opens it as UTF-8 with Yoruba
  // diacritics intact.
  return "﻿" + [header.join(","), ...lines].join("\r\n") + "\r\n";
}
