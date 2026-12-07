"use client";

import { usePathname } from "next/navigation";
import { exitPreview } from "@/app/preview-actions";
import styles from "./preview-bar.module.css";

export function PreviewBarControls() {
  const path = usePathname();
  return (
    <div className={styles.bar} role="status">
      <p className={styles.text}>
        <strong>Preview.</strong> You are seeing saved drafts, including anything not published yet.
        Visitors see the live version.
      </p>
      <form action={exitPreview}>
        <input type="hidden" name="path" value={path} />
        <button type="submit" className={styles.button}>
          Exit preview
        </button>
      </form>
    </div>
  );
}
