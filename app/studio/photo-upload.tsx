"use client";

import { useRef, useState } from "react";
import { genUploader } from "uploadthing/client";
import type { OurFileRouter } from "@/app/api/uploadthing/core";
import { PHOTO_MAX_FILES, PHOTO_TYPES, photoProblem } from "@/lib/studio/photos";
import styles from "./studio.module.css";

/*
  The studio's photo uploader: a button, a drop target, progress, and the
  reason a file was refused. It sends files to /api/uploadthing, which checks
  the studio session before UploadThing accepts a byte, and hands back each
  photo's URL. What happens to the URLs is the caller's business: fill a
  field, add photos to a piece, start new pieces.

  Uploading changes nothing on the site. The URLs land in the editor's draft,
  which still has to be saved and published like any other edit.
*/

const { uploadFiles } = genUploader<OurFileRouter>({ url: "/api/uploadthing", package: "ise-studio" });

export type Uploaded = { src: string; fileName: string };

type Status =
  | { kind: "idle" }
  | { kind: "uploading"; count: number; percent: number }
  | { kind: "done"; message: string }
  | { kind: "error"; message: string };

export function PhotoUpload({
  label,
  multiple = false,
  disabled = false,
  onUploaded,
}: {
  label: string;
  multiple?: boolean;
  disabled?: boolean;
  onUploaded: (photos: Uploaded[]) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const [over, setOver] = useState(false);
  const busy = status.kind === "uploading";

  async function send(list: FileList | File[]) {
    let files = Array.from(list);
    if (files.length === 0 || busy || disabled) return;
    if (!multiple) files = files.slice(0, 1);

    const refused = files.map(photoProblem).filter((problem): problem is string => problem !== null);
    files = files.filter((file) => photoProblem(file) === null);
    if (files.length > PHOTO_MAX_FILES) {
      refused.push(`Only ${PHOTO_MAX_FILES} at a time; the other ${files.length - PHOTO_MAX_FILES} were left out.`);
      files = files.slice(0, PHOTO_MAX_FILES);
    }
    if (files.length === 0) {
      setStatus({ kind: "error", message: refused.join(" ") });
      return;
    }

    setStatus({ kind: "uploading", count: files.length, percent: 0 });
    try {
      const result = await uploadFiles("studioMedia", {
        files,
        onUploadProgress: ({ totalProgress }) =>
          setStatus({ kind: "uploading", count: files.length, percent: Math.round(totalProgress) }),
      });
      onUploaded(result.map((file) => ({ src: file.ufsUrl, fileName: file.name })));
      const done =
        result.length === 1
          ? "Uploaded. Say what it shows, then save."
          : `${result.length} photos uploaded. Say what each shows, then save.`;
      setStatus(
        refused.length
          ? { kind: "error", message: `${done} Not uploaded: ${refused.join(" ")}` }
          : { kind: "done", message: done },
      );
    } catch (error) {
      const reason = error instanceof Error && error.message ? error.message : "The upload did not go through.";
      setStatus({ kind: "error", message: `${reason} Nothing was added.` });
    }
  }

  return (
    <div
      className={over ? `${styles.upload} ${styles.uploadOver}` : styles.upload}
      onDragOver={(event) => {
        if (busy || disabled || !event.dataTransfer.types.includes("Files")) return;
        event.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(event) => {
        if (busy || disabled) return;
        event.preventDefault();
        setOver(false);
        void send(event.dataTransfer.files);
      }}
    >
      <input
        ref={input}
        type="file"
        hidden
        multiple={multiple}
        accept={PHOTO_TYPES.join(",")}
        onChange={(event) => {
          if (event.target.files) void send(event.target.files);
          event.target.value = "";
        }}
      />
      <button
        type="button"
        className="ctaQuiet"
        disabled={busy || disabled}
        onClick={() => input.current?.click()}
      >
        {busy ? `Uploading ${status.count === 1 ? "photo" : `${status.count} photos`}… ${status.percent}%` : label}
      </button>
      <p
        aria-live="polite"
        className={status.kind === "error" ? styles.error : status.kind === "done" ? styles.success : styles.hint}
      >
        {status.kind === "done" || status.kind === "error"
          ? status.message
          : multiple
            ? "Or drop photos here. JPEG, PNG or WebP, up to 16 MB each."
            : "Or drop a photo here. JPEG, PNG or WebP, up to 16 MB."}
      </p>
    </div>
  );
}

/** A small preview, so alt text is written looking at the photo. */
export function Thumb({ src }: { src: string }) {
  if (!/^https:\/\/\S+$/.test(src)) return null;
  // A plain <img>: studio-only, and the optimiser would only add a hop.
  return <img className={styles.thumb} src={src} alt="" width={88} height={88} loading="lazy" />;
}
