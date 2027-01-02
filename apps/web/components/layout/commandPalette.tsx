"use client";

import { ArrowRight, Download, FolderKanban, Globe, Layers, Search } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Input } from "@/components/ui/input";
import { useLocaleNav } from "@/lib/useLocaleNav";
import { useI18n, usePortfolioStore } from "@/store/portfolioStore";

export function CommandPalette() {
  const { href, changeLocale, router } = useLocaleNav();
  const cmdOpen = usePortfolioStore((s) => s.cmdOpen);
  const setCmdOpen = usePortfolioStore((s) => s.setCmdOpen);
  const theme = usePortfolioStore((s) => s.theme);
  const projects = usePortfolioStore((s) => s.projects);
  const languages = usePortfolioStore((s) => s.languages);
  const resume = usePortfolioStore((s) => s.resume);
  const { loc, t } = useI18n();
  const [query, setQuery] = useState("");

  const enabled = theme?.cursor.cmdPalette ?? true;

  useEffect(() => {
    if (!enabled) return;
    function onKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setCmdOpen(!cmdOpen);
      } else if (event.key === "Escape" && cmdOpen) {
        setCmdOpen(false);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [cmdOpen, enabled, setCmdOpen]);

  const items = useMemo(() => {
    const list: {
      id: string;
      label: string;
      group: string;
      icon: "nav" | "project" | "lang" | "resume";
      action: () => void;
    }[] = [
      {
        id: "nav-home",
        label: t("navHome", "Home"),
        group: t("cmdPage", "Page"),
        icon: "nav",
        action: () => router.push(href("/")),
      },
      {
        id: "nav-about",
        label: t("navAbout", "About"),
        group: t("cmdPage", "Page"),
        icon: "nav",
        action: () => router.push(href("/about")),
      },
      {
        id: "nav-contact",
        label: t("navContact", "Contact"),
        group: t("cmdPage", "Page"),
        icon: "nav",
        action: () => router.push(href("/contact")),
      },
      ...projects.map((project) => ({
        id: `proj-${project.slug}`,
        label: `${project.idx} · ${loc(project.title)}`,
        group: loc(project.category, t("cmdProject", "Project")),
        icon: "project" as const,
        action: () => router.push(href(`/projects/${project.slug}`)),
      })),
      ...languages.map((lang) => ({
        id: `lang-${lang.code}`,
        label: `${t("cmdSwitchLang", "Switch language")}: ${lang.name} (${lang.nativeName})`,
        group: t("cmdLanguage", "Language"),
        icon: "lang" as const,
        action: () => void changeLocale(lang.code),
      })),
    ];

    if (resume?.url) {
      list.push({
        id: "download-resume",
        label: t("downloadResume", "Download Résumé"),
        group: t("cmdFile", "File"),
        icon: "resume",
        action: () => window.open(resume.url, "_blank", "noopener,noreferrer"),
      });
    }

    const q = query.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.group.toLowerCase().includes(q),
    );
  }, [changeLocale, href, languages, loc, projects, query, resume, router, t]);

  if (!cmdOpen || !enabled) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t("cmdPalette", "Command palette")}
      className="fixed inset-0 z-[100] flex items-start justify-center bg-black/75 p-4 pt-[12vh] backdrop-blur-sm"
      onClick={() => setCmdOpen(false)}
    >
      <div
        className="w-full max-w-lg overflow-hidden rounded-2xl border border-border bg-card shadow-[0_28px_80px_rgba(0,0,0,0.7)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2.5 border-b border-border px-4 py-3">
          <Search className="size-4 shrink-0 text-primary" aria-hidden="true" />
          <Input
            autoFocus
            aria-label={t("cmdSearchAria", "Search pages, projects, and languages")}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t("cmdPlaceholder", "Jump to project, page, or language…")}
            className="h-8 border-0 bg-transparent px-0 shadow-none focus-visible:ring-0"
          />
          <button
            type="button"
            onClick={() => setCmdOpen(false)}
            className="rounded-md border border-border px-2 py-0.5 font-mono text-[10px] text-muted-foreground hover:text-foreground"
          >
            ESC
          </button>
        </div>

        <ul className="max-h-80 overflow-y-auto p-2">
          {items.length === 0 ? (
            <li className="px-4 py-8 text-center text-sm text-muted-foreground">
              {t("cmdNoResults", "No results match")} &ldquo;{query}&rdquo;.
            </li>
          ) : (
            items.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => {
                    item.action();
                    setCmdOpen(false);
                    setQuery("");
                  }}
                  className="flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-start text-sm transition-colors hover:bg-background/80"
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    {item.icon === "project" ? (
                      <FolderKanban className="size-4 shrink-0 text-primary" aria-hidden="true" />
                    ) : item.icon === "lang" ? (
                      <Globe className="size-4 shrink-0 text-primary" aria-hidden="true" />
                    ) : item.icon === "resume" ? (
                      <Download className="size-4 shrink-0 text-primary" aria-hidden="true" />
                    ) : (
                      <Layers className="size-4 shrink-0 text-primary" aria-hidden="true" />
                    )}
                    <span className="truncate font-medium">{item.label}</span>
                  </span>
                  <span className="inline-flex shrink-0 items-center gap-1 font-mono text-[11px] text-muted-foreground">
                    <span>{item.group}</span>
                    <ArrowRight className="icon-dir size-3" aria-hidden="true" />
                  </span>
                </button>
              </li>
            ))
          )}
        </ul>
      </div>
    </div>
  );
}
