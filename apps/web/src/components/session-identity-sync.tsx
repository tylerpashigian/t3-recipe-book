"use client";

import { useSelectedLayoutSegment } from "next/navigation";
import { useEffect, useRef } from "react";
import { isSigningOut } from "~/service/auth-service";
import { useAuth } from "~/hooks/use-auth";
export default function SessionIdentitySync() {
  const { user, isPending, error } = useAuth();
  const segment = useSelectedLayoutSegment();
  const initialIdentity = useRef<string | null | undefined>(undefined);
  const reloading = useRef(false);
  const userId = user?.id ?? null;

  useEffect(() => {
    if (error != null || isPending || reloading.current || isSigningOut())
      return;

    // The first client session resolves identity for static pages; it is not an
    // account change. Only subsequent changes should discard personalized state.
    if (initialIdentity.current === undefined) {
      initialIdentity.current = userId;
    } else if (userId !== initialIdentity.current) {
      // The protected layout owns session expiry and preserves the return URL.
      if (!userId && segment === "(protected)") return;
      // Login owns the full navigation to the validated callback.
      if (
        userId &&
        window.location.pathname.replace(/\/$/, "") === "/auth/login"
      )
        return;
      reloading.current = true;
      // Refresh server-rendered identity and discard the previous user's query cache.
      window.location.reload();
    }
  }, [error, isPending, userId, segment]);

  return null;
}
