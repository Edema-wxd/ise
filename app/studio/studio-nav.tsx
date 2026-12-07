import Link from "next/link";
import { getSql } from "@/lib/db";
import { unreadCount } from "@/lib/studio/inquiries";
import styles from "./studio.module.css";

const SECTIONS = [
  { href: "/studio", label: "Inbox" },
  { href: "/studio/collections", label: "Collections" },
  { href: "/studio/projects", label: "Projects" },
  { href: "/studio/events", label: "Events" },
  { href: "/studio/photos", label: "Photos" },
  { href: "/studio/settings", label: "Settings" },
] as const;

/** Moves between the studio's own pages. Separate from the public nav, which
 *  visitors see and this is never part of. Only rendered on studio pages,
 *  after their access check, so the count is never shown to anyone else. */
export async function StudioNav({ current }: { current: string }) {
  const unread = await unreadCount(getSql());
  return (
    <nav aria-label="Studio" className={styles.studioNav}>
      {SECTIONS.map((section) => (
        <Link
          key={section.href}
          href={section.href}
          className={styles.studioNavLink}
          aria-current={section.href === current ? "page" : undefined}
        >
          {section.label}
          {section.href === "/studio" && unread ? (
            <span className={styles.count}>
              {" "}
              {unread}
              <span className={styles.visuallyHidden}> new</span>
            </span>
          ) : null}
        </Link>
      ))}
    </nav>
  );
}
