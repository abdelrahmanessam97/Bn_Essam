"use client";

import Link from "next/link";
import { useTransitionNav } from "@/components/motion/pageTransition";
import { useLocaleNav } from "@/lib/useLocaleNav";
import { useI18n, usePortfolioStore } from "@/store/portfolioStore";

export function FloatingDock() {
  const { path, href } = useLocaleNav();
  const transitionNav = useTransitionNav();
  const theme = usePortfolioStore((s) => s.theme);
  const content = usePortfolioStore((s) => s.content);
  const setCmdOpen = usePortfolioStore((s) => s.setCmdOpen);
  const { t } = useI18n();

  if (!(theme?.cursor.floatingDock ?? true)) return null;

  const footerSection = content?.sections.find((sec) => sec.id === "footer");
  const enDock =
    typeof footerSection?.fields.dockButton === "string" &&
    footerSection.fields.dockButton.trim()
      ? footerSection.fields.dockButton
      : "Let's talk";
  const dockButton = t("footerTextMe", enDock);

  return (
    <nav
      aria-label={t("dockAria", "Floating quick dock")}
      className="fixed bottom-3 left-1/2 z-40 flex max-w-[calc(100vw-20px)] -translate-x-1/2 items-center gap-1 rounded-2xl border border-border bg-background/90 px-2 py-1.5 shadow-2xl backdrop-blur-md sm:bottom-4 sm:gap-1.5 sm:px-3 sm:py-2"
    >
      <Link
        href={href("/")}
        onClick={(e) => {
          if (path !== "/" && !e.metaKey && !e.ctrlKey) {
            e.preventDefault();
            transitionNav("/", t("navHome", "HOME"));
          }
        }}
        className={`dock-item shrink-0 rounded-xl px-2.5 py-1.5 text-[11px] font-medium whitespace-nowrap sm:px-3 sm:text-xs ${
          path === "/"
            ? "bg-foreground/10 font-semibold text-foreground"
            : "text-foreground/85 hover:bg-foreground/8"
        }`}
      >
        {t("navHome", "Home")}
      </Link>
      <Link
        href={href("/about")}
        onClick={(e) => {
          if (path !== "/about" && !e.metaKey && !e.ctrlKey) {
            e.preventDefault();
            transitionNav("/about", t("navAbout", "ABOUT ME"));
          }
        }}
        className={`dock-item shrink-0 rounded-xl px-2.5 py-1.5 text-[11px] font-medium whitespace-nowrap sm:px-3 sm:text-xs ${
          path === "/about"
            ? "bg-foreground/10 font-semibold text-foreground"
            : "text-foreground/85 hover:bg-foreground/8"
        }`}
      >
        {t("navAbout", "About")}
      </Link>
      <Link
        href={href("/contact")}
        onClick={(e) => {
          if (path !== "/contact" && !e.metaKey && !e.ctrlKey) {
            e.preventDefault();
            transitionNav("/contact", t("navContact", "CONTACT"));
          }
        }}
        className={`dock-item shrink-0 rounded-xl px-2.5 py-1.5 text-[11px] font-medium whitespace-nowrap sm:px-3 sm:text-xs ${
          path === "/contact"
            ? "bg-foreground/10 font-semibold text-foreground"
            : "text-foreground/85 hover:bg-foreground/8"
        }`}
      >
        {t("navContact", "Contact")}
      </Link>

      {theme?.cursor.cmdPalette ?? true ? (
        <>
          <div
            className="hidden h-5 w-px shrink-0 bg-foreground/20 sm:block"
            aria-hidden="true"
          />
          <button
            type="button"
            onClick={() => setCmdOpen(true)}
            aria-label={t("openCmd", "Open command palette")}
            className="dock-item display-mono hidden shrink-0 rounded-xl px-2.5 py-1.5 text-xs font-bold text-primary hover:bg-foreground/8 sm:inline-flex"
          >
            ⌘K
          </button>
        </>
      ) : null}

      <Link
        href={href("/contact")}
        onClick={(e) => {
          if (path !== "/contact" && !e.metaKey && !e.ctrlKey) {
            e.preventDefault();
            transitionNav("/contact", t("navContact", "CONTACT"));
          }
        }}
        className="dock-item shrink-0 rounded-xl bg-primary px-2.5 py-1.5 text-[11px] font-bold whitespace-nowrap text-primary-foreground sm:px-3 sm:text-xs"
      >
        {dockButton}
      </Link>
    </nav>
  );
}
