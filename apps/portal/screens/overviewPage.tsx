"use client";

import {
  AlertCircle,
  ArrowRight,
  Briefcase,
  Cpu,
  FileUp,
  FolderKanban,
  Globe,
  Image as ImageIcon,
  Layers,
  LayoutGrid,
  Mail,
  Menu,
  MousePointerClick,
  Palette,
  RefreshCw,
  Rocket,
  Search,
  Sparkles,
  Terminal,
  User,
  Zap,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { apiRequest, peekApiCache } from "@/lib/useApi";
import { useAuthStore } from "@/store/authStore";
import type {
  LanguageSummary,
  Pagination,
  ProjectSummary,
  SiteContent,
} from "@/types/api";

interface Counts {
  messages: number;
  unread: number;
  projects: number;
  visibleProjects: number;
  sections: number;
  visibleSections: number;
  languages: number;
}

function readCachedCounts(): Counts | null {
  const messages = peekApiCache<{ success: true; pagination: Pagination }>(
    "/messages?page=1&limit=1",
  );
  const unread = peekApiCache<{ success: true; pagination: Pagination }>(
    "/messages?page=1&limit=1&read=false",
  );
  const projects = peekApiCache<{
    success: true;
    data: ProjectSummary[];
    pagination: Pagination;
  }>("/projects?page=1&limit=1");
  const visibleProjects = peekApiCache<{ success: true; pagination: Pagination }>(
    "/projects?page=1&limit=1&visible=true",
  );
  const content = peekApiCache<{ success: true; data: SiteContent }>("/content");
  const languages = peekApiCache<{
    success: true;
    data: LanguageSummary[];
    pagination: Pagination;
  }>("/languages?page=1&limit=1");
  if (!messages || !unread || !projects || !visibleProjects || !content || !languages) {
    return null;
  }
  return {
    messages: messages.pagination.total,
    unread: unread.pagination.total,
    projects: projects.pagination.total,
    visibleProjects: visibleProjects.pagination.total,
    sections: content.data.sections.length,
    visibleSections: content.data.sections.filter((section) => section.visible).length,
    languages: languages.pagination.total,
  };
}

const ACTIONS = [
  {
    href: "/media",
    title: "Upload résumé",
    detail: "Any file type, visitors download it",
    icon: FileUp,
  },
  {
    href: "/sections/hero",
    title: "Change hero photo / avatar",
    detail: "Upload a portrait, pick a frame",
    icon: ImageIcon,
  },
  {
    href: "/sections/navbar",
    title: "Edit navbar logo & links",
    detail: "Logo, wordmark, menu links",
    icon: Menu,
  },
  {
    href: "/sections/hero",
    title: "Edit hero section",
    detail: "Text, image, 3D, spacing",
    icon: Sparkles,
  },
  {
    href: "/sections/projects",
    title: "Manage selected work",
    detail: "Titles, photos, visibility",
    icon: FolderKanban,
  },
  {
    href: "/sections/capabilities",
    title: "Capability icons",
    detail: "Text, icons, images, spacing",
    icon: Cpu,
  },
  {
    href: "/sections/about",
    title: "About portrait",
    detail: "Story text and avatar",
    icon: User,
  },
];

const MAP = [
  { href: "/sections/navbar", label: "Navbar", icon: Menu },
  { href: "/sections/hero", label: "Hero", icon: Sparkles },
  { href: "/sections/philosophy", label: "Marquee & statement", icon: Zap },
  { href: "/sections/projects", label: "Selected work", icon: FolderKanban },
  { href: "/sections/capabilities", label: "Capabilities", icon: Cpu },
  { href: "/sections/arsenal", label: "Technical arsenal", icon: Terminal },
  { href: "/sections/experience", label: "Career timeline", icon: Briefcase },
  { href: "/sections/contact", label: "Contact form", icon: Mail },
  { href: "/sections/footer", label: "Footer & dock", icon: LayoutGrid },
  { href: "/sections/about", label: "About page", icon: User },
  { href: "/sections/projectDetail", label: "Project detail page", icon: Layers },
  { href: "/sections/preloader", label: "Loading screen", icon: Rocket },
  { href: "/colors", label: "Colors", icon: Palette },
  { href: "/motion", label: "Animations & layout", icon: Sparkles },
  { href: "/scroll", label: "Scroll, cursor, click", icon: MousePointerClick },
  { href: "/media", label: "Media & résumé", icon: ImageIcon },
];

export function OverviewPage() {
  const name = useAuthStore((state) => state.admin?.name ?? "Admin");
  const hydrated = useAuthStore((state) => state.hydrated);
  const accessToken = useAuthStore((state) => state.accessToken);
  const [counts, setCounts] = useState<Counts | null>(() => readCachedCounts());
  const [loading, setLoading] = useState(() => !readCachedCounts());
  const [error, setError] = useState<string | null>(null);

  const fetchCounts = useCallback(async (reload = false) => {
    const cache = reload ? ({ cache: "reload" } as const) : {};
    const [messages, unread, projects, visibleProjects, content, languages] =
      await Promise.all([
        apiRequest<{ success: true; pagination: Pagination }>(
          "/messages?page=1&limit=1",
          cache,
        ),
        apiRequest<{ success: true; pagination: Pagination }>(
          "/messages?page=1&limit=1&read=false",
          cache,
        ),
        apiRequest<{
          success: true;
          data: ProjectSummary[];
          pagination: Pagination;
        }>("/projects?page=1&limit=1", cache),
        apiRequest<{ success: true; pagination: Pagination }>(
          "/projects?page=1&limit=1&visible=true",
          cache,
        ),
        apiRequest<{ success: true; data: SiteContent }>("/content", cache),
        apiRequest<{
          success: true;
          data: LanguageSummary[];
          pagination: Pagination;
        }>("/languages?page=1&limit=1", cache),
      ]);
    return {
      messages: messages.pagination.total,
      unread: unread.pagination.total,
      projects: projects.pagination.total,
      visibleProjects: visibleProjects.pagination.total,
      sections: content.data.sections.length,
      visibleSections: content.data.sections.filter((s) => s.visible).length,
      languages: languages.pagination.total,
    };
  }, []);

  async function retryLoad() {
    if (!counts) setLoading(true);
    setError(null);
    try {
      setCounts(await fetchCounts(true));
    } catch (reason: unknown) {
      setError(
        reason instanceof Error ? reason.message : "Could not load overview.",
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!hydrated || !accessToken) return;
    let active = true;
    const cached = readCachedCounts();
    if (cached) {
      queueMicrotask(() => {
        if (!active) return;
        setCounts(cached);
        setLoading(false);
        setError(null);
      });
      return () => {
        active = false;
      };
    }
    fetchCounts()
      .then((nextCounts) => {
        if (!active) return;
        setCounts(nextCounts);
        setError(null);
      })
      .catch((reason: unknown) => {
        if (!active) return;
        setError(
          reason instanceof Error ? reason.message : "Could not load overview.",
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [hydrated, accessToken, fetchCounts]);

  return (
    <section className="grid min-w-0 gap-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-lg font-bold tracking-tight sm:text-xl">
            Welcome back, {name}
          </h1>
          <p className="mt-1 text-xs leading-5 text-muted-foreground sm:text-sm">
            Every part of your website is controlled here. Press{" "}
            <kbd className="rounded border border-border bg-card px-1.5 py-0.5 font-mono text-[11px]">
              ⌘K
            </kbd>{" "}
            or{" "}
            <kbd className="rounded border border-border bg-card px-1.5 py-0.5 font-mono text-[11px]">
              /
            </kbd>{" "}
            to jump to any setting.
          </p>
        </div>
        <Button
          type="button"
          onClick={() => window.dispatchEvent(new Event("portal-open-search"))}
        >
          <Search className="size-4" aria-hidden="true" />
          Search settings
        </Button>
      </div>

      {error ? (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-destructive/35 bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          <span className="flex items-center gap-2">
            <AlertCircle className="size-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            loading={loading}
            onClick={() => void retryLoad()}
          >
            {!loading ? <RefreshCw className="size-3.5" aria-hidden="true" /> : null}
            Retry
          </Button>
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat
          href="/inbox"
          icon={Mail}
          label="Messages"
          loading={loading && !counts}
          value={counts ? String(counts.messages) : "—"}
          detail={counts ? `${counts.unread} unread` : "Inbox messages"}
        />
        <Stat
          href="/sections/projects"
          icon={FolderKanban}
          label="Projects live"
          loading={loading && !counts}
          value={
            counts ? `${counts.visibleProjects} / ${counts.projects}` : "—"
          }
          detail="Visible projects"
        />
        <Stat
          href="/motion"
          icon={Layers}
          label="Sections visible"
          loading={loading && !counts}
          value={
            counts ? `${counts.visibleSections} / ${counts.sections}` : "—"
          }
          detail="Reorder in Animations & Layout"
        />
        <Stat
          href="/languages"
          icon={Globe}
          label="Languages"
          loading={loading && !counts}
          value={counts ? String(counts.languages) : "—"}
          detail="Configured locales"
        />
      </div>

      <div className="space-y-3">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
          Quick actions
        </p>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {ACTIONS.map((action) => {
            const Icon = action.icon;
            return (
              <Link
                key={action.title}
                href={action.href}
                className="group flex cursor-pointer items-start gap-3 rounded-xl border border-border bg-card p-4 transition-colors duration-200 hover:border-primary/70 hover:bg-card/80"
              >
                <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg border border-border bg-background text-primary transition-colors duration-200 group-hover:border-primary/40 group-hover:bg-primary/10">
                  <Icon className="size-4" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate text-xs font-semibold text-foreground">
                      {action.title}
                    </p>
                    <ArrowRight
                      className="size-3.5 shrink-0 text-muted-foreground transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-primary"
                      aria-hidden="true"
                    />
                  </div>
                  <p className="mt-1 text-[11px] leading-4 text-muted-foreground">
                    {action.detail}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      </div>

      <div className="space-y-3">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
          Where to change what
        </p>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {MAP.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className="group flex cursor-pointer items-center justify-between gap-2 rounded-lg border border-border bg-card px-3.5 py-2.5 text-xs transition-colors duration-200 hover:border-primary/70"
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  <Icon
                    className="size-3.5 shrink-0 text-muted-foreground transition-colors duration-200 group-hover:text-primary"
                    aria-hidden="true"
                  />
                  <span className="truncate font-medium">{item.label}</span>
                </span>
                <ArrowRight
                  className="size-3.5 shrink-0 text-muted-foreground transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-primary"
                  aria-hidden="true"
                />
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function Stat({
  href,
  icon: Icon,
  label,
  value,
  detail,
  loading,
}: {
  href: string;
  icon: typeof Mail;
  label: string;
  value: string;
  detail: string;
  loading: boolean;
}) {
  return (
    <Link
      href={href}
      className="group flex cursor-pointer flex-col justify-between rounded-xl border border-border bg-card p-4 transition-colors duration-200 hover:border-primary/70"
    >
      <div className="flex items-center justify-between gap-2">
        <p className="text-[11px] font-medium text-muted-foreground">{label}</p>
        <Icon
          className="size-4 text-muted-foreground transition-colors duration-200 group-hover:text-primary"
          aria-hidden="true"
        />
      </div>
      {loading ? (
        <Skeleton className="mt-2 h-8 w-20" />
      ) : (
        <p className="mt-1.5 text-2xl font-bold tracking-tight">{value}</p>
      )}
      <p className="mt-1 text-[11px] text-muted-foreground">{detail}</p>
    </Link>
  );
}
