import type { Metadata } from "next";
import Link from "next/link";
import { ImageSlot, toneAt } from "@/components/motif-field";
import { PageIntro } from "@/components/page-intro";
import { getCopy, getProjects } from "@/lib/content";
import styles from "./projects.module.css";

/* Cached so the page still prerenders; publishing page copy invalidates it. */
export async function generateMetadata(): Promise<Metadata> {
  "use cache";
  const copy = await getCopy();
  return { title: copy.projects.title, description: copy.projects.description };
}

export default async function ProjectsPage() {
  const [projects, copy] = await Promise.all([getProjects(), getCopy()]);

  return (
    <main>
      <PageIntro title={copy.projects.title}>{copy.projects.intro}</PageIntro>

      <section className="band bandPaper">
        <div className="wrap">
          <ul className={styles.list}>
            {projects.map((project, index) => (
              <li key={project.slug} className={styles.item}>
                <Link href={`/projects/${project.slug}`} className={styles.media}>
                  <ImageSlot
                    describes={`${project.title}, ISE Studio project`}
                    src={project.image}
                    tone={toneAt(index)}
                    shape="wide"
                    sizes="(min-width: 50rem) 55vw, 100vw"
                  />
                </Link>
                <div className={styles.copy}>
                  <h2 className={styles.title}>
                    <Link href={`/projects/${project.slug}`} className={styles.titleLink}>
                      {project.title}
                    </Link>
                  </h2>
                  <p className={`spec ${styles.meta}`}>
                    {project.year}. {project.role}.
                  </p>
                  <p className={styles.summary}>{project.summary}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </main>
  );
}
