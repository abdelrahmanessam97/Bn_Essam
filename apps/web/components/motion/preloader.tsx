"use client";

import { useEffect, useRef, useState } from "react";
import { BrandLogo } from "@/components/shared/brandLogo";
import { useReducedMotion } from "@/lib/useReducedMotion";
import { useI18n, usePortfolioStore } from "@/store/portfolioStore";

export function Preloader() {
  const initialized = usePortfolioStore((s) => s.initialized);
  const theme = usePortfolioStore((s) => s.theme);
  const content = usePortfolioStore((s) => s.content);
  const logoUrl = usePortfolioStore((s) => s.logoUrl);
  const reducedMotion = useReducedMotion();
  const { t } = useI18n();

  const [pct, setPct] = useState(0);
  const [exiting, setExiting] = useState(false);
  const [done, setDone] = useState(false);

  const initializedRef = useRef(initialized);
  useEffect(() => {
    initializedRef.current = initialized;
  }, [initialized]);

  const preloaderOn = theme?.motion.preloaderOn ?? true;
  const speed = Math.max(0.4, theme?.motion.preloaderSpeed ?? 1);

  useEffect(() => {
    const nav = performance.getEntriesByType("navigation")[0] as
      | PerformanceNavigationTiming
      | undefined;
    if (nav?.type === "reload" || reducedMotion || !preloaderOn) {
      queueMicrotask(() => setDone(true));
      return;
    }

    let rafId = 0;
    let startTime = 0;
    let current = 0;
    let finished = false;
    const durationMs = 1150 / speed;

    const tick = (now: number) => {
      if (!startTime) startTime = now;
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / durationMs);
      // Smooth cubic ease-out for fluid 60fps counter
      const eased = 1 - Math.pow(1 - t, 3);
      const cap = initializedRef.current ? 100 : 94;
      const target = eased * cap;

      current += (target - current) * 0.22;
      if (initializedRef.current && t >= 1 && current > 99.2) {
        current = 100;
      }

      const display = Math.min(100, Math.round(current));
      setPct(display);

      if (display >= 100 && initializedRef.current && !finished) {
        finished = true;
        setExiting(true);
        window.setTimeout(() => setDone(true), 720);
        return;
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [preloaderOn, reducedMotion, speed]);

  function skip() {
    setPct(100);
    setExiting(true);
    window.setTimeout(() => setDone(true), 420);
  }

  if (done) return null;

  const custom = content?.customText ?? {};
  const brandPart1 = custom.brandPart1 || "ABD";
  const brandPart2 = custom.brandPart2 || "ELRAHMAN";
  const brandSub = custom.brandSub || "ESSAM // STUDIO 26";

  const statusText =
    pct < 35
      ? t("preloaderConnecting", "CONNECTING TO SERVER")
      : pct < 80
        ? t("preloaderInit", "INITIALIZING KINETIC STAGE")
        : t("preloaderReady", "STAGE READY");

  return (
    <div
      id="globalPreloader"
      role="status"
      aria-live="polite"
      aria-label={t("preloaderAria", "Loading portfolio stage")}
      className={`fixed inset-0 z-[110] flex select-none flex-col justify-between bg-background p-6 text-foreground sm:p-12 ${
        exiting ? "preloader-exit pointer-events-none" : ""
      }`}
    >
      <div className="display-mono flex items-center justify-between text-xs tracking-widest text-muted-foreground">
        <div className="flex items-center gap-2.5">
          <BrandLogo logoUrl={logoUrl} size="sm" />
          <span>{t("preloaderEngine", "PORTFOLIO ENGINE // 2026")}</span>
        </div>
        <button
          type="button"
          onClick={skip}
          className="rounded border border-border px-2.5 py-1 text-muted-foreground transition-colors hover:border-primary hover:text-foreground"
        >
          {t("preloaderSkip", "SKIP")}
        </button>
      </div>

      <div className="flex flex-col items-center justify-center">
        <div
          id="preloaderCounter"
          className="display-serif text-[76px] leading-none font-bold tracking-tight tabular-nums sm:text-[156px]"
        >
          {String(pct).padStart(2, "0")}
        </div>
        <div className="display-mono mt-4 text-xs tracking-[0.28em] text-muted-foreground uppercase">
          {statusText}
        </div>
      </div>

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <BrandLogo logoUrl={logoUrl} size="md" />
          <div>
            <div dir="ltr" className="bidi-ltr display-extended text-xs font-black tracking-wider uppercase sm:text-sm">
              <span>{brandPart1} </span>
              <span className="text-primary">{brandPart2}</span>
            </div>
            <div className="display-mono text-[10px] tracking-widest text-muted-foreground">
              {brandSub}
            </div>
          </div>
        </div>

        <div className="w-44 space-y-1.5 sm:w-64">
          <div className="display-mono flex justify-between text-[11px] text-muted-foreground">
            <span>{t("preloaderLoading", "LOADING ASSETS")}</span>
            <span>{pct}%</span>
          </div>
          <div className="h-[2px] w-full overflow-hidden bg-foreground/15">
            <div
              className="h-full origin-left bg-primary"
              style={{ transform: `scaleX(${pct / 100})` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
