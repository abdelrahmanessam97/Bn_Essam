"use client";

import type { ReactNode } from "react";
import { Suspense, useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { localeFromPath } from "@/lib/localePath";
import { CommandPalette } from "@/components/layout/commandPalette";
import { FloatingDock } from "@/components/layout/floatingDock";
import { Footer } from "@/components/layout/footer";
import { Navbar } from "@/components/layout/navbar";
import { MotionChrome } from "@/components/motion/motionEffects";
import { PageTransitionOverlay } from "@/components/motion/pageTransition";
import { Preloader } from "@/components/motion/preloader";
import { StatusScreen } from "@/components/shared/statusScreen";
import { useLocaleSeed } from "@/components/layout/localeProvider";
import { connectWebSocket } from "@/lib/realtime";
import { useI18n, usePortfolioStore } from "@/store/portfolioStore";

export function PortfolioShell({ children }: { children: ReactNode }) {
  const initialized = usePortfolioStore((s) => s.initialized);
  const error = usePortfolioStore((s) => s.error);
  const content = usePortfolioStore((s) => s.content);
  const bootstrap = usePortfolioStore((s) => s.bootstrap);
  const reload = usePortfolioStore((s) => s.reload);
  const locale = usePortfolioStore((s) => s.locale);
  const switchLocale = usePortfolioStore((s) => s.switchLocale);
  const seed = useLocaleSeed();
  const pathname = usePathname();
  const { t } = useI18n();
  const reloadTimer = useRef<number | null>(null);
  const prevPathRef = useRef(pathname);

  useEffect(() => {
    if (!initialized) {
      void bootstrap();
    }
  }, [bootstrap, initialized]);

  useEffect(() => {
    if (prevPathRef.current === pathname) return;
    prevPathRef.current = pathname;
    const urlLocale = localeFromPath(pathname) ?? seed?.locale;
    if (!initialized || !urlLocale || urlLocale === locale) return;
    void switchLocale(urlLocale);
  }, [initialized, locale, pathname, seed?.locale, switchLocale]);

  useEffect(() => {
    if (!initialized || error) return;
    return connectWebSocket(() => {
      if (reloadTimer.current) window.clearTimeout(reloadTimer.current);
      reloadTimer.current = window.setTimeout(() => {
        void reload();
      }, 120);
    });
  }, [error, initialized, reload]);

  if (error && !content) {
    return (
      <StatusScreen
        code="500"
        title={t("apiUnavailable", "Portfolio API Unavailable")}
        description={t(
          error.includes("unreachable") ? "apiUnreachable" : "apiLoadError",
          error,
        )}
        onRetry={() => void bootstrap()}
      />
    );
  }

  return (
    <div className="relative flex min-h-screen flex-col bg-background text-foreground">
      <Preloader />
      <Suspense fallback={null}>
        <PageTransitionOverlay />
      </Suspense>
      <MotionChrome />
      <Suspense
        fallback={
          <div className="h-[68px] border-b border-border bg-background/80" />
        }
      >
        <Navbar />
      </Suspense>
      <div id="stageShell" className="relative z-10 flex-1">
        {children}
      </div>
      <Suspense fallback={null}>
        <Footer />
      </Suspense>
      <Suspense fallback={null}>
        <FloatingDock />
      </Suspense>
      <CommandPalette />
    </div>
  );
}
