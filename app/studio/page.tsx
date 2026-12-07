import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { PageIntro } from "@/components/page-intro";
import { getSql } from "@/lib/db";
import {
  countByStatus,
  filterQuery,
  INQUIRY_KINDS,
  isMissingMigration,
  LIST_LIMIT,
  listInquiries,
  NOTES_MAX,
  parseFilter,
  STATUS_LABELS,
  STATUSES,
  type Filter,
  type Inquiry,
  type Status,
} from "@/lib/studio/inquiries";
import { getStudioAccess } from "@/lib/studio/session";
import { ConfirmButton } from "./confirm-button";
import { deleteInquiry, saveInquiryNotes, setInquiryStatus } from "./inbox-actions";
import { SignOutButton } from "./sign-out";
import { StudioNav } from "./studio-nav";
import styles from "./studio.module.css";

export const metadata: Metadata = {
  title: "Studio inbox",
  robots: { index: false, follow: false },
};

/*
  Nothing on this page can render before the session is known, so there is no
  useful static shell to stream: the route blocks on `cookies()` by design.
  `instant = false` tells Cache Components that, instead of asking for the
  session read to be wrapped in Suspense or cached — neither of which is right
  for an auth gate.
*/
export const instant = false;

const when = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Lagos" });

const BADGE: Record<Status, string> = { new: "changed", read: "draft", replied: "live", archived: "muted" };

/** What the buttons on an inquiry offer, given where it stands now. */
const NEXT: Record<Status, Status[]> = {
  new: ["read", "replied", "archived"],
  read: ["replied", "archived", "new"],
  replied: ["archived", "read"],
  archived: ["new"],
};

const ACTION_LABELS: Record<Status, string> = {
  new: "Mark as new",
  read: "Mark as read",
  replied: "Mark as replied",
  archived: "Archive",
};

function FilterLink({ filter, current, children }: { filter: Filter; current: Filter; children: React.ReactNode }) {
  const active = filter.status === current.status && filter.kind === current.kind;
  return (
    <Link
      href={`/studio${filterQuery(filter)}`}
      className={styles.filterLink}
      aria-current={active ? "page" : undefined}
    >
      {children}
    </Link>
  );
}

function InquiryItem({ inquiry }: { inquiry: Inquiry }) {
  const subject = encodeURIComponent(`Your ${inquiry.kind === "commission" ? "commission" : "message"} to ISE Studio`);
  return (
    <li className={styles.item}>
      <p className={styles.itemHead}>
        <span className={styles.kind}>{inquiry.kind}</span>
        <time dateTime={inquiry.createdAt}>{when.format(new Date(inquiry.createdAt))}</time>
        <span className={`${styles.badge} ${styles[BADGE[inquiry.status]]}`}>{STATUS_LABELS[inquiry.status]}</span>
      </p>
      <p className={styles.from}>
        {inquiry.name}, <a href={`mailto:${inquiry.email}?subject=${subject}`}>{inquiry.email}</a>
      </p>
      <p className={styles.message}>{inquiry.message}</p>

      <div className={styles.itemActions}>
        <form action={setInquiryStatus} className={styles.inline}>
          <input type="hidden" name="id" value={inquiry.id} />
          {NEXT[inquiry.status].map((status) => (
            <button key={status} type="submit" name="status" value={status} className={styles.iconButton}>
              {ACTION_LABELS[status]}
            </button>
          ))}
        </form>
        <form action={deleteInquiry}>
          <input type="hidden" name="id" value={inquiry.id} />
          <ConfirmButton
            className={styles.textButton}
            label={`Delete the inquiry from ${inquiry.name}`}
            confirm={`Delete the inquiry from ${inquiry.name} for good? Archive it instead if you might need it again.`}
          >
            Delete
          </ConfirmButton>
        </form>
      </div>

      {/* Keyed by the last change, so a saved note replaces the field's
          starting value instead of the browser keeping the old one. */}
      <form action={saveInquiryNotes} className={styles.notes} key={inquiry.updatedAt ?? "never"}>
        <input type="hidden" name="id" value={inquiry.id} />
        <label htmlFor={`notes-${inquiry.id}`} className={styles.label}>
          Studio notes
        </label>
        <textarea
          id={`notes-${inquiry.id}`}
          name="notes"
          rows={2}
          maxLength={NOTES_MAX}
          defaultValue={inquiry.notes}
          className={styles.input}
          placeholder="Quote sent, sizes agreed, follow up on the 12th…"
        />
        <p className={styles.hint}>Only the studio sees these.</p>
        <button type="submit" className="ctaQuiet">
          Save note
        </button>
      </form>
    </li>
  );
}

/**
 * The studio's view of what came through the custom-orders form, and where
 * each one stands.
 *
 * proxy.ts already redirects a visitor with no session cookie, but that is an
 * optimistic check. Access is decided here, the same as every studio page:
 * the session and the STUDIO_EMAILS allowlist.
 */
export default async function StudioPage(props: PageProps<"/studio">) {
  const studio = await getStudioAccess();
  if (!studio.ok) {
    if (studio.reason === "not-allowed") redirect("/studio/collections");
    redirect("/auth/sign-in");
  }

  const filter = parseFilter(await props.searchParams);
  const sql = getSql()!;

  let inquiries: Inquiry[] = [];
  let counts: Record<Status, number> = { new: 0, read: 0, replied: 0, archived: 0 };
  let problem = "";
  try {
    [inquiries, counts] = await Promise.all([listInquiries(sql, filter), countByStatus(sql)]);
  } catch (error) {
    if (isMissingMigration(error)) {
      problem = "The inbox needs a database update first: run npm run db:migrate (it applies db/004_inquiry_status.sql).";
    } else {
      console.error("inbox: query failed", error);
      problem = "The inbox could not be read just now. Try again in a minute.";
    }
  }
  const open = counts.new + counts.read + counts.replied;
  const total = open + counts.archived;

  return (
    <main>
      <PageIntro title="Studio inbox">
        Signed in as {studio.email}. Everything the custom-orders form has taken, newest first.
      </PageIntro>

      <section className="band bandPaper">
        <div className={`wrap ${styles.layout}`}>
          <StudioNav current="/studio" />

          {problem ? (
            <p className={styles.error} role="alert">
              {problem}
            </p>
          ) : (
            <div className={styles.inbox}>
              <nav aria-label="Filter by status" className={styles.filters}>
                <FilterLink filter={{ ...filter, status: "open" }} current={filter}>
                  Open ({open})
                </FilterLink>
                {STATUSES.map((status) => (
                  <FilterLink key={status} filter={{ ...filter, status }} current={filter}>
                    {STATUS_LABELS[status]} ({counts[status]})
                  </FilterLink>
                ))}
                <FilterLink filter={{ ...filter, status: "all" }} current={filter}>
                  All ({total})
                </FilterLink>
              </nav>
              <nav aria-label="Filter by type" className={styles.filters}>
                <FilterLink filter={{ ...filter, kind: "all" }} current={filter}>
                  Every type
                </FilterLink>
                {INQUIRY_KINDS.map((kind) => (
                  <FilterLink key={kind} filter={{ ...filter, kind }} current={filter}>
                    {kind === "commission" ? "Commissions" : "General"}
                  </FilterLink>
                ))}
              </nav>

              <div className={styles.toolbar}>
                {/* A plain link: the browser downloads it rather than navigating. */}
                <a href={`/studio/inbox/export${filterQuery(filter)}`} className="ctaQuiet" download>
                  Download as CSV
                </a>
                <p className={styles.meta}>
                  {inquiries.length === LIST_LIMIT
                    ? `Showing the newest ${LIST_LIMIT}. The CSV has all of them.`
                    : `${inquiries.length} shown.`}
                </p>
              </div>

              {inquiries.length === 0 ? (
                <p className={styles.meta}>
                  {total === 0 ? "Nothing yet. The form has not been used." : "Nothing matches this filter."}
                </p>
              ) : (
                <ul className={styles.list}>
                  {inquiries.map((inquiry) => (
                    <InquiryItem key={inquiry.id} inquiry={inquiry} />
                  ))}
                </ul>
              )}
            </div>
          )}

          <SignOutButton />
        </div>
      </section>
    </main>
  );
}
