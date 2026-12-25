"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { AdminPublic } from "@/types/api";

interface AuthState {
  admin: AdminPublic | null;
  accessToken: string | null;
  refreshToken: string | null;
  hydrated: boolean;
  setHydrated: () => void;
  setSession: (session: {
    admin: AdminPublic;
    accessToken: string;
    refreshToken: string;
  }) => void;
  setTokens: (accessToken: string, refreshToken: string) => void;
  setAdmin: (admin: AdminPublic) => void;
  clearSession: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      admin: null,
      accessToken: null,
      refreshToken: null,
      hydrated: false,
      setHydrated: () => set({ hydrated: true }),
      setSession: ({ admin, accessToken, refreshToken }) =>
        set({ admin, accessToken, refreshToken }),
      setTokens: (accessToken, refreshToken) => set({ accessToken, refreshToken }),
      setAdmin: (admin) => set({ admin }),
      clearSession: () =>
        set({ admin: null, accessToken: null, refreshToken: null }),
    }),
    {
      name: "portal-session",
      partialize: (state) => ({
        admin: state.admin,
        accessToken: state.accessToken,
        refreshToken: state.refreshToken,
      }),
      onRehydrateStorage: () => (state) => {
        state?.setHydrated();
      },
    },
  ),
);
