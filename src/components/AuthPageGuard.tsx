"use client";

import { useEffect } from "react";
import { resolvePostAuthPath } from "@/lib/constants";

/**
 * Prevents browsers from showing a stale cached /login or /signup page when an
 * already-authenticated user presses the Back button (bfcache restore).
 */
export function AuthPageGuard() {
  useEffect(() => {
    const checkAndRedirect = () => {
      fetch("/api/auth/me", { cache: "no-store" })
        .then((res) => (res.ok ? res.json() : null))
        .then(
          (
            data: { user?: { role?: string; profileCompleted?: boolean } } | null
          ) => {
            if (data?.user) {
              window.location.replace(
                resolvePostAuthPath(data.user.role, data.user.profileCompleted)
              );
            }
          }
        )
        .catch(() => {});
    };

    const handlePageShow = (event: PageTransitionEvent) => {
      if (event.persisted) {
        checkAndRedirect();
      }
    };

    window.addEventListener("pageshow", handlePageShow);
    return () => window.removeEventListener("pageshow", handlePageShow);
  }, []);

  return null;
}
