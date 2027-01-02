"use client";

import { usePathname, useRouter } from "next/navigation";
import { useCallback } from "react";
import {
  persistLocale,
  stripLocale,
  withLocale,
} from "@/lib/localePath";
import { useI18n, usePortfolioStore } from "@/store/portfolioStore";

export function useLocaleNav() {
  const pathname = usePathname();
  const router = useRouter();
  const { locale } = useI18n();
  const switchLocale = usePortfolioStore((s) => s.switchLocale);
  const path = stripLocale(pathname);

  const href = useCallback(
    (to: string) => withLocale(to, locale),
    [locale],
  );

  const changeLocale = useCallback(
    async (code: string) => {
      persistLocale(code);
      await switchLocale(code);
      const next = withLocale(
        `${stripLocale(pathname)}${window.location.search}${window.location.hash}`,
        code,
      );
      router.replace(next);
    },
    [pathname, router, switchLocale],
  );

  return { locale, path, href, changeLocale, router };
}
