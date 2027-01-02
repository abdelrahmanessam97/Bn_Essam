"use client";

import {
  ArrowUpRight,
  Briefcase,
  Check,
  Cpu,
  FolderKanban,
  Globe,
  Home,
  Mail,
  Terminal,
  User,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { smoothScrollToSection } from "@/components/motion/motionEffects";
import { useTransitionNav } from "@/components/motion/pageTransition";
import { BrandLogo } from "@/components/shared/brandLogo";
import { LanguageFlag } from "@/components/shared/languageFlag";
import { useLocaleNav } from "@/lib/useLocaleNav";
import { useI18n, usePortfolioStore } from "@/store/portfolioStore";

export function Navbar() {
  const { path, href, changeLocale } = useLocaleNav();
  const transitionNav = useTransitionNav();
  const content = usePortfolioStore((s) => s.content);
  const theme = usePortfolioStore((s) => s.theme);
  const languages = usePortfolioStore((s) => s.languages);
  const logoUrl = usePortfolioStore((s) => s.logoUrl);
  const { locale, t } = useI18n();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [langOpen, setLangOpen] = useState(false);
  const langRef = useRef<HTMLDivElement | null>(null);
  const drawerRef = useRef<HTMLDivElement | null>(null);
  const menuBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    const isInsideMenu = (target: Node | null) =>
      Boolean(
        target &&
          (drawerRef.current?.contains(target) ||
            menuBtnRef.current?.contains(target)),
      );

    function onPointerDown(e: PointerEvent) {
      const target = e.target as Node | null;
      if (langRef.current && target && !langRef.current.contains(target)) {
        setLangOpen(false);
      }
      if (!isInsideMenu(target)) {
        setMobileOpen(false);
      }
    }
    function onFocusIn(e: FocusEvent) {
      const target = e.target as Node | null;
      if (!isInsideMenu(target)) {
        setMobileOpen(false);
      }
      if (langRef.current && target && !langRef.current.contains(target)) {
        setLangOpen(false);
      }
    }
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setLangOpen(false);
        setMobileOpen(false);
      }
    }
    function onWindowBlur() {
      setMobileOpen(false);
      setLangOpen(false);
    }
    function onResize() {
      if (window.innerWidth >= 1024) {
        setMobileOpen(false);
      }
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("focusin", onFocusIn);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("blur", onWindowBlur);
    window.addEventListener("resize", onResize, { passive: true });
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("focusin", onFocusIn);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("blur", onWindowBlur);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  const custom = content?.customText ?? {};
  const brandPart1 = custom.brandPart1 || "ABD";
  const brandPart2 = custom.brandPart2 || "ELRAHMAN";
  const brandSub = custom.brandSub || "ESSAM // STUDIO 26";
  const enAvailability = custom.availability || "AVAILABLE FOR WORK";
  const availability =
    t("availability", enAvailability);
  const shimmer = theme?.motion.brandTextStyle === "shimmer";
  const showLangSwitcher =
    (theme?.cursor.langSwitcher ?? true) && languages.length > 0;

  const currentLang =
    languages.find((l) => l.code === locale) ?? languages[0] ?? null;

  const sectionIcons = [
    {
      href: "/#sec-projects",
      sectionId: "projects",
      label: t("navWork", "WORK"),
      icon: FolderKanban,
    },
    {
      href: "/#sec-capabilities",
      sectionId: "capabilities",
      label: t("navCapabilities", "EXPERTISE"),
      icon: Cpu,
    },
    {
      href: "/#sec-arsenal",
      sectionId: "arsenal",
      label: t("navArsenal", "ARSENAL"),
      icon: Terminal,
    },
    {
      href: "/#sec-experience",
      sectionId: "experience",
      label: t("navExperience", "CAREER"),
      icon: Briefcase,
    },
    {
      href: "/contact",
      sectionId: null,
      label: t("navContact", "CONTACT"),
      icon: Mail,
      transitionLabel: t("navContact", "CONTACT"),
    },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/85 backdrop-blur-xl">
      <div className="relative mx-auto flex h-[68px] max-w-7xl items-center justify-between gap-3 px-4 sm:px-8">
        <Link
          href={href("/")}
          data-cursor={t("homeCursor", "HOME")}
          onClick={(e) => {
            if (path !== "/" && !e.metaKey && !e.ctrlKey) {
              e.preventDefault();
              transitionNav("/", t("navHome", "HOME"));
            }
          }}
          className="group flex min-w-0 items-center gap-3"
        >
          <BrandLogo
            logoUrl={logoUrl}
            size="md"
            className="transition-transform duration-300 group-hover:scale-105"
          />
          <div className="min-w-0 overflow-hidden">
            <div dir="ltr" className="bidi-ltr display-extended flex items-center gap-1.5 truncate text-xs font-black tracking-wider uppercase sm:text-sm">
              <span className={shimmer ? "brand-shimmer" : "text-foreground"}>
                {brandPart1}
              </span>
              <span className="text-primary">{brandPart2}</span>
            </div>
            <p className="display-mono hidden truncate text-[10px] tracking-widest text-muted-foreground sm:block">
              {brandSub}
            </p>
          </div>
        </Link>

        <div className="ms-auto flex items-center gap-2">
          <Link
            href={href("/contact")}
            aria-label={availability}
            onClick={(e) => {
              if (path !== "/contact" && !e.metaKey && !e.ctrlKey) {
                e.preventDefault();
                transitionNav("/contact", t("navContact", "CONTACT"));
              }
            }}
            className="nav-avail display-mono !hidden sm:!inline-flex"
          >
            <span className="nav-avail-dot" aria-hidden="true" />
            <span className="nav-avail-text">{availability}</span>
          </Link>

          {showLangSwitcher ? (
            <div ref={langRef} className="relative">
              <button
                type="button"
                onClick={() => setLangOpen((o) => !o)}
                aria-expanded={langOpen}
                aria-label={`${t("languageAria", "Language")} ${currentLang?.name ?? locale}`}
                className="nav-icon-btn"
              >
                {currentLang ? (
                  <LanguageFlag
                    code={currentLang.code}
                    name={currentLang.name}
                    size="sm"
                  />
                ) : (
                  <Globe className="size-[17px]" aria-hidden="true" />
                )}
                <span className="nav-icon-tooltip display-mono uppercase">
                  {currentLang?.nativeName || currentLang?.name || locale}
                </span>
              </button>

              {langOpen ? (
                <div
                  role="menu"
                  aria-label={t("selectLanguage", "Select Language")}
                  className="lang-menu-pop absolute end-0 z-50 mt-2 w-60 space-y-1 rounded-xl border border-border bg-card/95 p-1.5 shadow-[0_20px_50px_rgba(0,0,0,0.85)] backdrop-blur-xl"
                >
                  <div className="display-mono border-b border-border px-2.5 py-1.5 text-[10px] tracking-widest text-muted-foreground uppercase">
                    {t("selectLanguage", "Select Language")}
                  </div>
                  {languages.map((lang) => {
                    const active = lang.code === locale;
                    return (
                      <button
                        key={lang.code}
                        type="button"
                        role="menuitem"
                        aria-label={`${t("switchLanguage", "Switch language to")} ${lang.name}`}
                        onClick={() => {
                          setLangOpen(false);
                          void changeLocale(lang.code);
                        }}
                        className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-xs transition-colors ${
                          active
                            ? "bg-foreground/10 font-semibold text-foreground"
                            : "text-foreground/85 hover:bg-foreground/6"
                        }`}
                      >
                        <span className="flex min-w-0 items-center gap-2.5">
                          <LanguageFlag
                            code={lang.code}
                            name={lang.name}
                            size="md"
                          />
                          <span className="truncate">
                            {lang.nativeName || lang.name}
                          </span>
                        </span>
                        <span className="flex shrink-0 items-center gap-1.5">
                          <span className="display-mono rounded bg-foreground/8 px-1.5 py-0.5 text-[9px] text-muted-foreground uppercase">
                            {lang.code}
                          </span>
                          <span className="display-mono text-[10px] text-muted-foreground uppercase">
                            {lang.direction}
                          </span>
                          {active ? (
                            <Check
                              className="size-3.5 text-primary"
                              aria-hidden="true"
                            />
                          ) : null}
                        </span>
                      </button>
                    );
                  })}
                </div>
              ) : null}
            </div>
          ) : null}

          {path !== "/about" ? (
            <div className="beam-wrap !hidden sm:!inline-flex">
              <Link
                href={href("/about")}
                aria-label={t("aboutMeAria", "About me")}
                onClick={(e) => {
                  if (!e.metaKey && !e.ctrlKey) {
                    e.preventDefault();
                    transitionNav("/about", t("navAbout", "ABOUT ME"));
                  }
                }}
                className="nav-icon-btn beam-inner"
              >
                <User className="size-[17px]" aria-hidden="true" />
                <span className="nav-icon-tooltip display-mono">{t("navAbout", "ABOUT ME")}</span>
              </Link>
            </div>
          ) : null}

          {path !== "/" ? (
            <div className="beam-wrap !hidden sm:!inline-flex">
              <Link
                href={href("/")}
                aria-label={t("homeAria", "Home")}
                onClick={(e) => {
                  if (!e.metaKey && !e.ctrlKey) {
                    e.preventDefault();
                    transitionNav("/", t("navHome", "HOME"));
                  }
                }}
                className="nav-icon-btn beam-inner"
              >
                <Home className="size-[17px]" aria-hidden="true" />
                <span className="nav-icon-tooltip display-mono">{t("navHome", "HOME")}</span>
              </Link>
            </div>
          ) : null}

          <button
            ref={menuBtnRef}
            type="button"
            onClick={() => setMobileOpen((open) => !open)}
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav-drawer"
            aria-label={
              mobileOpen
                ? t("closeNav", "Close navigation menu")
                : t("openNav", "Open navigation menu")
            }
            className={`nav-bars ${mobileOpen ? "is-open" : ""}`}
          >
            <i aria-hidden="true" />
            <i aria-hidden="true" />
            <i aria-hidden="true" />
          </button>
        </div>
      </div>

      <div
        aria-hidden="true"
        onClick={() => setMobileOpen(false)}
        className={`mobile-nav-backdrop lg:hidden ${mobileOpen ? "is-open" : ""}`}
      />

      <div
        ref={drawerRef}
        id="mobile-nav-drawer"
        aria-hidden={!mobileOpen}
        className={`mobile-nav-panel lg:hidden ${mobileOpen ? "is-open" : ""}`}
      >
        <div className="mobile-nav-inner px-3 pt-2 pb-4 sm:px-6">
          <div className="overflow-hidden rounded-2xl border border-primary/25 bg-card/95 p-3 shadow-[0_24px_60px_-14px_rgba(0,0,0,0.9)] backdrop-blur-2xl">
            <div className="mb-2 flex items-center justify-between border-b border-border/70 px-2 pb-2.5">
              <span className="display-mono text-[10px] tracking-[0.2em] text-muted-foreground uppercase">
                {t("mobileNavigation", "NAVIGATION")}
              </span>
              <span className="display-mono inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[10px] text-emerald-400">
                <span className="size-1.5 rounded-full bg-emerald-400 pulse-dot" />
                {availability}
              </span>
            </div>

            <nav
              aria-label={t("mobileNavAria", "Mobile navigation")}
              className="display-mono grid grid-cols-1 gap-1.5 text-xs tracking-widest sm:grid-cols-2"
            >
              {[
                {
                  href: "/",
                  label: t("navHome", "HOME"),
                  icon: Home,
                  transitionLabel: t("navHome", "HOME"),
                },
                ...sectionIcons,
                {
                  href: "/about",
                  label: t("navAbout", "ABOUT ME"),
                  icon: User,
                  transitionLabel: t("navAbout", "ABOUT ME"),
                },
              ].map((item, idx) => {
                const Icon = item.icon;
                const isActive =
                  item.href === "/"
                    ? path === "/"
                    : path === item.href;
                return (
                  <Link
                    key={item.href}
                    href={href(item.href)}
                    tabIndex={mobileOpen ? 0 : -1}
                    style={{
                      transitionDelay: mobileOpen ? `${idx * 35 + 30}ms` : "0ms",
                    }}
                    onClick={(e) => {
                      setMobileOpen(false);
                      if (e.metaKey || e.ctrlKey) return;
                      if ("sectionId" in item && item.sectionId) {
                        e.preventDefault();
                        if (path === "/") {
                          smoothScrollToSection(item.sectionId);
                        } else {
                          transitionNav(item.href, item.label.toUpperCase());
                        }
                        return;
                      }
                      if (item.transitionLabel && path !== item.href) {
                        e.preventDefault();
                        transitionNav(item.href, item.transitionLabel);
                      }
                    }}
                    className={`mobile-nav-link group flex min-h-12 items-center justify-between gap-3 rounded-xl border px-3 py-2.5 uppercase ${
                      isActive
                        ? "border-primary/45 bg-primary/12 text-primary"
                        : "border-border/60 bg-foreground/[0.02] text-foreground hover:border-primary/40 hover:bg-primary/8 hover:text-primary"
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-3">
                      <span
                        className={`flex size-8 shrink-0 items-center justify-center rounded-lg border transition-colors ${
                          isActive
                            ? "border-primary/50 bg-primary/15 text-primary"
                            : "border-border bg-card text-primary group-hover:border-primary/50"
                        }`}
                      >
                        <Icon className="size-4" aria-hidden="true" />
                      </span>
                      <span className="truncate font-semibold">{item.label}</span>
                    </span>
                    <ArrowUpRight
                      className="icon-dir size-4 shrink-0 text-muted-foreground transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-primary"
                      aria-hidden="true"
                    />
                  </Link>
                );
              })}
            </nav>
          </div>
        </div>
      </div>
    </header>
  );
}
