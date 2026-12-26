"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import {
  applyStudioThemeToDom,
  DEFAULT_THEME_COLORS,
} from "@/lib/themeDom";
import type { ThemeColors } from "@/types/api";

interface StudioThemeState {
  colors: ThemeColors;
  activePreset: string;
  logoUrl: string | null;
  setTheme: (colors: ThemeColors, activePreset?: string) => void;
  setLogoUrl: (logoUrl: string | null) => void;
}

export const useThemeStore = create<StudioThemeState>()(
  persist(
    (set, get) => ({
      colors: DEFAULT_THEME_COLORS,
      activePreset: "noir",
      logoUrl: null,
      setTheme: (colors, activePreset) => {
        set((state) => ({
          colors,
          activePreset: activePreset ?? state.activePreset,
        }));
        applyStudioThemeToDom(colors, get().logoUrl);
      },
      setLogoUrl: (logoUrl) => {
        set({ logoUrl });
        applyStudioThemeToDom(get().colors, logoUrl);
      },
    }),
    {
      name: "portal-theme",
      onRehydrateStorage: () => (state) => {
        if (state) {
          applyStudioThemeToDom(state.colors, state.logoUrl);
        }
      },
    },
  ),
);
