import { createUploadthing, type FileRouter } from "uploadthing/next";
import { UploadThingError } from "uploadthing/server";
import { PHOTO_MAX_FILES } from "@/lib/studio/photos";
import { getStudioAccess } from "@/lib/studio/session";

const f = createUploadthing();

/**
 * Upload endpoint for studio photography.
 *
 * Open only to a signed-in studio account: the middleware runs the same
 * `getStudioAccess()` check every studio page and Server Action runs —
 * session plus the `STUDIO_EMAILS` allowlist — and refuses everyone else
 * before UploadThing hands out an upload URL. It fails closed: with auth or
 * the database unconfigured, nobody can upload.
 *
 * The file types are named rather than `image`, because `next/image` cannot
 * resize HEIC and a browser outside Safari cannot show it. iPhones convert to
 * JPEG when a photo is picked through a web form, so this mostly bites files
 * copied off a phone by cable; the studio uploader says so before sending.
 * Keep the types and limits here in step with `lib/studio/photos.ts`.
 */
const PHOTO = { maxFileSize: "16MB", maxFileCount: PHOTO_MAX_FILES } as const;

export const ourFileRouter = {
  /** Collection, piece, project and event photography. */
  studioMedia: f(
    { "image/jpeg": PHOTO, "image/png": PHOTO, "image/webp": PHOTO },
    /* The client takes the file URL as soon as the bytes land, without waiting
       for UploadThing to call this server back. Nothing below needs to run
       before the editor can use the photo, and a callback that cannot reach
       the app (a protected preview deployment, say) would otherwise leave the
       upload spinning. */
    { awaitServerData: false },
  )
    .middleware(async () => {
      const access = await getStudioAccess();
      if (!access.ok) {
        throw new UploadThingError({
          code: "FORBIDDEN",
          message:
            access.reason === "unconfigured"
              ? "Uploads are not set up on this site yet."
              : "Your studio session has ended. Sign in again, then retry.",
        });
      }
      return { uploadedBy: access.email };
    })
    .onUploadComplete(async ({ file, metadata }) => {
      console.log("uploadthing: stored", file.ufsUrl, "by", metadata.uploadedBy);
    }),
} satisfies FileRouter;

export type OurFileRouter = typeof ourFileRouter;
