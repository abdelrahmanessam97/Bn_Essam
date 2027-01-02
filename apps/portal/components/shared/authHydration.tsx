"use client";

import { useEffect } from "react";
import { persistPortalSession } from "@/lib/sessionCookie";
import { refreshSession } from "@/lib/useApi";
import { useAuthStore } from "@/store/authStore";

export function AuthHydration() {
  useEffect(() => {
    let active = true;

    const restore = async () => {
      try {
        const refreshed = await refreshSession();
        if (!active) return;
        const signedIn =
          refreshed || Boolean(useAuthStore.getState().accessToken);
        persistPortalSession(signedIn);
        if (!signedIn) useAuthStore.getState().clearSession();
      } finally {
        if (active) useAuthStore.getState().setHydrated();
      }
    };

    const start = () => {
      void restore();
    };
    const unsub = useAuthStore.persist.onFinishHydration(start);
    if (useAuthStore.persist.hasHydrated()) start();
    return () => {
      active = false;
      unsub();
    };
  }, []);

  return null;
}
