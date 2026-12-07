import Link from "next/link";
import { PageIntro } from "@/components/page-intro";
import { getCopy, getNav } from "@/lib/content";
import styles from "./not-found.module.css";

export default async function NotFound() {
  const [nav, copy] = await Promise.all([getNav(), getCopy()]);

  return (
    <main>
      <PageIntro title={copy.notFound.title}>{copy.notFound.intro}</PageIntro>

      <section className="band">
        <div className="wrap">
          <ul className={styles.links}>
            {nav.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className={styles.link}>
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </main>
  );
}
