import type { Metadata } from "next";
import Link from "next/link";
import { ImageSlot } from "@/components/motif-field";
import { PageIntro } from "@/components/page-intro";
import { getCollections, getCopy } from "@/lib/content";
import styles from "./collections.module.css";

/* Cached so the page still prerenders; publishing page copy invalidates it. */
export async function generateMetadata(): Promise<Metadata> {
  "use cache";
  const copy = await getCopy();
  return { title: copy.collections.title, description: copy.collections.description };
}

export default async function CollectionsPage() {
  const [collections, copy] = await Promise.all([getCollections(), getCopy()]);

  return (
    <main>
      <PageIntro title={copy.collections.title}>{copy.collections.intro}</PageIntro>

      <section className="band bandPaper">
        <div className="wrap">
          <ul className={styles.collections}>
            {collections.map((collection, index) => (
              <li key={collection.slug} className={styles.collection}>
                <Link href={`/collections/${collection.slug}`} className={styles.link}>
                  <ImageSlot
                    describes={`${collection.name} from ISE Studio`}
                    src={collection.image}
                    tone={collection.tone}
                    shape="wide"
                    sizes="(min-width: 50rem) 50vw, 100vw"
                  />
                </Link>
                <div className={styles.copy}>
                  <h2 className={styles.name}>
                    <Link href={`/collections/${collection.slug}`} className={styles.nameLink}>
                      {collection.name}
                    </Link>
                  </h2>
                  <p className={styles.blurb}>{collection.intro}</p>
                  <p className={`spec ${styles.count}`}>
                    {collection.pieces.length} pieces in this collection
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </main>
  );
}
