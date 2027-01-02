"use client";

import { useLayoutEffect } from "react";
import {
  applyPortfolioThemeDom,
  readStoredLogoUrl,
  readStoredThemeColors,
} from "@/lib/themeDom";
import { usePortfolioStore } from "@/store/portfolioStore";

export function ThemeRestore() {
  const theme = usePortfolioStore((state) => state.theme);
  const logoUrl = usePortfolioStore((state) => state.logoUrl);
  const locale = usePortfolioStore((state) => state.locale);

  useLayoutEffect(() => {
    const colors = theme?.colors ?? readStoredThemeColors();
    if (!colors) return;
    const resolvedLogo = theme ? logoUrl : (logoUrl ?? readStoredLogoUrl());
    applyPortfolioThemeDom(colors, resolvedLogo);
  }, [theme, logoUrl, locale]);

  return null;
}
