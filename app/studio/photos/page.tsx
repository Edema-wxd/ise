import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PageIntro } from "@/components/page-intro";
import { getSql } from "@/lib/db";
import { formatBytes, GRACE_HOURS, HISTORY_DAYS } from "@/lib/studio/photo-cleanup";
import { findUnusedPhotos, getUploadApi } from "@/lib/studio/photo-store";
import { getStudioAccess } from "@/lib/studio/session";
import { ConfirmButton } from "../confirm-button";
import { SignOutButton } from "../sign-out";
import { StudioNav } from "../studio-nav";
import styles from "../studio.module.css";
import { removeUnusedPhotos } from "./actions";

export const metadata: Metadata = {
  title: "Photos — Studio",
  robots: { index: false, follow: false },
};

/* Blocks on the session, like every studio page. */
export const instant = false;

const when = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeZone: "Africa/Lagos" });

/** Photos on UploadThing that nothing uses any more, and a way to clear them. */
export default async function PhotosPage(props: PageProps<"/studio/photos">) {
  const studio = await getStudioAccess();
  if (!studio.ok) {
    if (studio.reason === "not-allowed") redirect("/studio/collections");
    redirect("/auth/sign-in");
  }

  const query = await props.searchParams;
  const removed = typeof query.removed === "string" ? Number(query.removed) : null;
  const api = getUploadApi();
  const appId = process.env.UPLOADTHING_APP_ID;

  let result: Awaited<ReturnType<typeof findUnusedPhotos>> | null = null;
  let problem = "";
  if (!api) {
    problem = "UPLOADTHING_TOKEN is not set, so the studio cannot see the photo store.";
  } else {
    try {
      result = await findUnusedPhotos(getSql()!, api);
    } catch (error) {
      console.error("photos: could not list files", error);
      problem = "UploadThing could not be reached just now. Try again in a minute.";
    }
  }
  const bytes = result?.unused.reduce((sum, file) => sum + file.size, 0) ?? 0;
  const count = result?.unused.length ?? 0;
  const noun = count === 1 ? "photo" : "photos";

  return (
    <main>
      <PageIntro title="Photos">
        Removing a photo from an entry takes it off the site, not out of storage. This lists the
        photos nothing uses any more, so they can be cleared.
      </PageIntro>

      <section className="band bandPaper">
        <div className={`wrap ${styles.layout}`}>
          <StudioNav current="/studio/photos" />

          {removed !== null && Number.isFinite(removed) ? (
            <p className={styles.success} role="status">
              {removed === 1 ? "Removed 1 photo." : `Removed ${removed} photos.`}
            </p>
          ) : null}

          {problem ? (
            <p className={styles.error} role="alert">
              {problem}
            </p>
          ) : result ? (
            <>
              <p className={styles.meta}>
                {result.total} {result.total === 1 ? "photo" : "photos"} in storage.{" "}
                {count === 0 ? "All of them are in use." : `${count} unused, ${formatBytes(bytes)} in all.`}
              </p>
              <p className={styles.hint}>
                In use means a draft or live version of anything, including deleted entries, a
                setting, or a history version from the last {HISTORY_DAYS} days. Photos uploaded in
                the last {GRACE_HOURS} hours are kept in case they are in an editor that has not been
                saved. Loading a history version older than {HISTORY_DAYS} days after a cleanup shows
                the pattern where a removed photo was.
              </p>

              {count > 0 ? (
                <>
                  <ul className={styles.photoGrid}>
                    {result.unused.map((file) => (
                      <li key={file.key} className={styles.photoCell}>
                        {appId ? (
                          // A plain <img>: studio-only, and the optimiser would only add a hop.
                          <img
                            className={styles.thumb}
                            src={`https://${appId}.ufs.sh/f/${file.key}`}
                            alt=""
                            width={88}
                            height={88}
                            loading="lazy"
                          />
                        ) : null}
                        <span className={styles.meta}>
                          {file.name}
                          <br />
                          {formatBytes(file.size)}, {when.format(new Date(file.uploadedAt))}
                        </span>
                      </li>
                    ))}
                  </ul>
                  <form action={removeUnusedPhotos}>
                    <ConfirmButton
                      className="cta"
                      confirm={`Remove ${count} unused ${noun} from storage for good? This cannot be undone.`}
                    >
                      Remove {count} unused {noun}
                    </ConfirmButton>
                  </form>
                </>
              ) : null}
            </>
          ) : null}

          <SignOutButton />
        </div>
      </section>
    </main>
  );
}
