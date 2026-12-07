"use client";

import { useRouter } from "next/navigation";
import { endPreview } from "@/app/preview-actions";
import { authClient } from "@/lib/auth/client";

export function SignOutButton() {
  const router = useRouter();
  return (
    <button
      className="ctaQuiet"
      onClick={async () => {
        await authClient.signOut();
        // A signed-out browser should stop seeing drafts too.
        await endPreview();
        router.push("/auth/sign-in");
        router.refresh();
      }}
    >
      Sign out
    </button>
  );
}
