import type { Metadata } from "next";
import { PageIntro } from "@/components/page-intro";
import { getCopy, getSite, stepsOf } from "@/lib/content";
import { InquiryForm } from "./inquiry-form";
import styles from "./contact.module.css";

/* Cached so the page still prerenders; publishing page copy invalidates it. */
export async function generateMetadata(): Promise<Metadata> {
  "use cache";
  const copy = await getCopy();
  return { title: copy.contact.title, description: copy.contact.description };
}

export default async function ContactPage() {
  const [site, copy] = await Promise.all([getSite(), getCopy()]);

  return (
    <main>
      <PageIntro title={copy.contact.title}>{copy.contact.intro}</PageIntro>

      <section className="band bandPaper">
        <div className={`wrap ${styles.layout}`}>
          <InquiryForm />

          <aside className={styles.aside}>
            <h2 className={styles.asideHeading}>{copy.contact.asideHeading}</h2>
            <p className={styles.asideBody}>{copy.contact.asideBody}</p>
            <ul className={styles.contacts}>
              <li>
                <a href={`mailto:${site.email}`} className={styles.contactLink}>
                  {site.email}
                </a>
              </li>
              <li>
                <a
                  href={`https://instagram.com/${site.instagram}`}
                  className={styles.contactLink}
                  rel="me noreferrer"
                  target="_blank"
                >
                  @{site.instagram} on Instagram
                </a>
              </li>
            </ul>

            <h2 className={styles.asideHeading}>{copy.contact.stepsHeading}</h2>
            <ol className={styles.steps}>
              {stepsOf(copy).map((step, i) => (
                <li key={i}>{step}</li>
              ))}
            </ol>
          </aside>
        </div>
      </section>
    </main>
  );
}
