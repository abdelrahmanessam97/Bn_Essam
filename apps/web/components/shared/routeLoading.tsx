"use client";

import { BrandLogo } from "@/components/shared/brandLogo";
import { useI18n, usePortfolioStore } from "@/store/portfolioStore";

export function RouteLoading() {
  const { t } = useI18n();
  const logoUrl = usePortfolioStore((state) => state.logoUrl);

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={t("pageLoadingAria", "Loading page")}
      className="flex min-h-[50vh] flex-col items-center justify-center gap-4 px-6 py-20 text-center"
    >
      <BrandLogo logoUrl={logoUrl} size="lg" />
      <div className="h-0.5 w-16 bg-primary" />
      <p className="display-extended text-2xl font-black tracking-widest uppercase sm:text-4xl">
        {t("pageLoading", "LOADING")}
      </p>
      <p className="display-mono text-xs tracking-[0.22em] text-muted-foreground uppercase">
        {t("pageTransitionLoading", "OPENING PAGE")}
      </p>
    </div>
  );
}
