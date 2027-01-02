"use client";

import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { BrandLogo } from "@/components/shared/brandLogo";
import { localeFromPath, withLocale, DEFAULT_LOCALE } from "@/lib/localePath";
import { useReducedMotion } from "@/lib/useReducedMotion";
import { useI18n, usePortfolioStore } from "@/store/portfolioStore";

function localizeHref(href: string, locale: string) {
  return withLocale(href, locale);
}

function currentLocale() {
  if (typeof window === "undefined") return DEFAULT_LOCALE;
  return localeFromPath(window.location.pathname) ?? DEFAULT_LOCALE;
}

interface TransitionDetail {
  href: string;
  label: string;
}

export function triggerTransitionNav(href: string, label: string) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent<TransitionDetail>("ae-page-transition", {
      detail: { href: localizeHref(href, currentLocale()), label },
    }),
  );
}

export function useTransitionNav() {
  const router = useRouter();
  const reducedMotion = useReducedMotion();
  const { locale } = useI18n();
  const fx = usePortfolioStore(
    (s) => s.theme?.motion.pageTransition ?? "Curtain Wipe",
  );

  return useCallback(
    (href: string, label: string) => {
      const localized = localizeHref(href, locale);
      router.prefetch(localized);
      if (reducedMotion || fx === "None" || fx === "off") {
        router.push(localized);
        return;
      }
      triggerTransitionNav(localized, label);
    },
    [fx, locale, reducedMotion, router],
  );
}

export function PageTransitionOverlay() {
  const pathname = usePathname();
  const router = useRouter();
  const reducedMotion = useReducedMotion();
  const logoUrl = usePortfolioStore((s) => s.logoUrl);
  const fx = usePortfolioStore(
    (s) => s.theme?.motion.pageTransition ?? "Curtain Wipe",
  );
  const pageEnter = usePortfolioStore(
    (s) => s.theme?.motion.pageEnter ?? "depth",
  );
  const { t } = useI18n();
  const [active, setActive] = useState<{
    mode: "curtain" | "pixel" | "iris";
    label: string;
    key: number;
  } | null>(null);
  const prevPathRef = useRef(pathname);
  const timersRef = useRef<number[]>([]);

  const clearTimers = () => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
  };

  // Smoothly scroll to top & run [data-enter] choreography on real route transitions
  useEffect(() => {
    if (prevPathRef.current === pathname) return;
    prevPathRef.current = pathname;

    const hash = window.location.hash;
    if (hash && hash.startsWith("#sec-")) {
      const targetId = hash.slice(5);
      window.setTimeout(() => {
        window.dispatchEvent(
          new CustomEvent<{ sectionId: string }>("ae-smooth-scroll-to", {
            detail: { sectionId: targetId },
          }),
        );
      }, 140);
    } else if (!hash) {
      window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
    }

    const shell = document.getElementById("stageShell");
    if (!shell) return;
    if (reducedMotion || pageEnter === "none") {
      shell.classList.remove("pe-init", "pe-run");
      return;
    }

    shell.setAttribute("data-pe", pageEnter);
    shell.classList.remove("pe-run");
    shell.classList.add("pe-init");

    let raf2 = 0;
    const raf1 = window.requestAnimationFrame(() => {
      raf2 = window.requestAnimationFrame(() => {
        shell.classList.remove("pe-init");
        shell.classList.add("pe-run");
      });
    });

    const cleanupTimer = window.setTimeout(() => {
      shell.classList.remove("pe-run", "pe-init");
    }, 1050);

    return () => {
      window.cancelAnimationFrame(raf1);
      if (raf2) window.cancelAnimationFrame(raf2);
      window.clearTimeout(cleanupTimer);
    };
  }, [pageEnter, pathname, reducedMotion]);

  useEffect(() => {
    const handler = (event: Event) => {
      const custom = event as CustomEvent<TransitionDetail>;
      const { href, label } = custom.detail;
      const normalizedFx = fx.toLowerCase();

      clearTimers();
      router.prefetch(href);

      if (normalizedFx.includes("flip")) {
        const shell = document.getElementById("stageShell");
        if (shell) {
          shell.classList.remove("anim-flip3d");
          void shell.offsetWidth;
          shell.classList.add("anim-flip3d");
        }
        timersRef.current.push(
          window.setTimeout(() => {
            router.push(href);
          }, 220),
          window.setTimeout(() => {
            shell?.classList.remove("anim-flip3d");
          }, 720),
        );
        return;
      }

      const mode: "curtain" | "pixel" | "iris" = normalizedFx.includes("pixel")
        ? "pixel"
        : normalizedFx.includes("iris")
          ? "iris"
          : "curtain";

      setActive({ mode, label, key: Date.now() });
      timersRef.current.push(
        window.setTimeout(() => {
          router.push(href);
        }, 250),
        window.setTimeout(() => {
          setActive(null);
        }, 820),
      );
    };

    window.addEventListener("ae-page-transition", handler);
    return () => {
      clearTimers();
      window.removeEventListener("ae-page-transition", handler);
    };
  }, [fx, router]);

  if (!active) return null;

  if (active.mode === "pixel") {
    return (
      <div
        key={active.key}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[95] grid grid-cols-8 grid-rows-6"
      >
        {Array.from({ length: 48 }).map((_, idx) => (
          <div
            key={idx}
            className="animate-pulse"
            style={{
              backgroundColor:
                idx % 5 === 0 ? "var(--primary)" : "var(--background)",
              animationDelay: `${(idx % 8) * 24}ms`,
            }}
          />
        ))}
      </div>
    );
  }

  if (active.mode === "iris") {
    return (
      <div
        key={active.key}
        aria-hidden="true"
        className="anim-iris pointer-events-none fixed inset-0 z-[95] bg-primary"
      />
    );
  }

  return (
    <div
      key={active.key}
      aria-hidden="true"
      className="anim-curtain pointer-events-none fixed inset-0 z-[95] flex items-center justify-center bg-background text-foreground"
    >
      <div className="space-y-3 text-center">
        <div className="mx-auto flex justify-center">
          <BrandLogo logoUrl={logoUrl} size="lg" />
        </div>
        <div className="mx-auto h-0.5 w-16 bg-primary" />
        <div className="display-extended text-3xl font-black tracking-widest uppercase sm:text-5xl">
          {active.label}
        </div>
        <div className="display-mono text-xs tracking-[0.22em] text-muted-foreground uppercase">
          {t("pageTransitionLoading", "OPENING PAGE")}
        </div>
      </div>
    </div>
  );
}
