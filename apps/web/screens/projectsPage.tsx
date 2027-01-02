"use client";

import { ArrowLeft, ArrowUpRight, LayoutGrid, List } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { useTransitionNav } from "@/components/motion/pageTransition";
import { PageHydrated } from "@/components/shared/pageHydrated";
import { PaginationBar } from "@/components/shared/paginationBar";
import { RemoteImage } from "@/components/shared/remoteImage";
import { TiltCard } from "@/components/shared/tiltCard";
import { useLocaleNav } from "@/lib/useLocaleNav";
import { apiRequest } from "@/lib/useApi";
import { useI18n, usePortfolioStore } from "@/store/portfolioStore";
import type { PaginatedResponse, ProjectData } from "@/types/api";

const ARCHIVE_PAGE_SIZE = 4;

export function ProjectsPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const transitionNav = useTransitionNav();
  const storeProjects = usePortfolioStore((s) => s.projects);
  const dataVersion = usePortfolioStore((s) => s.dataVersion);
  const theme = usePortfolioStore((s) => s.theme);
  const { href } = useLocaleNav();
  const { loc, t } = useI18n();

  const rawPage = Number(searchParams.get("page") ?? "1");
  const currentPage = Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1;
  const activeScope = searchParams.get("scope") ?? "";

  const defaultLayout = theme?.motion.projectLayout ?? "editorial";
  const [layoutOverride, setLayoutOverride] = useState<"editorial" | "bento" | null>(null);
  const layout = layoutOverride ?? defaultLayout;
  const showImagesGlobal = theme?.scene3d.showProjectImages ?? true;
  const stagger = theme?.motion.srStagger ?? 55;

  const queryKey = `${currentPage}::${activeScope}`;

  const [pagedData, setPagedData] = useState<{
    key: string;
    items: ProjectData[];
    total: number;
    totalPages: number;
    page: number;
  } | null>(null);

  const scopeItems = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of storeProjects) {
      const label = p.scope?.trim();
      if (label) {
        counts.set(label, (counts.get(label) ?? 0) + 1);
      }
    }
    return Array.from(counts.entries()).map(([scope, count]) => ({
      scope,
      count,
    }));
  }, [storeProjects]);

  function buildProjectsPath(pageNum: number, scopeVal: string) {
    const qs = new URLSearchParams({
      page: String(pageNum),
      limit: String(ARCHIVE_PAGE_SIZE),
    });
    if (scopeVal) qs.set("scope", scopeVal);
    return `/projects?${qs.toString()}`;
  }

  function prefetchTab(pageNum: number, scopeVal: string) {
    void apiRequest<PaginatedResponse<ProjectData>>(
      buildProjectsPath(pageNum, scopeVal),
    ).catch(() => {});
  }

  useEffect(() => {
    let active = true;
    const path = buildProjectsPath(currentPage, activeScope);

    apiRequest<PaginatedResponse<ProjectData>>(path)
      .then((res) => {
        if (!active) return;
        setPagedData({
          key: queryKey,
          items: res.data,
          total: res.pagination.total,
          totalPages: Math.max(1, res.pagination.totalPages),
          page: res.pagination.page,
        });
      })
      .catch(() => {
        // Fallback to instant client-side filtered store projects
      });

    return () => {
      active = false;
    };
  }, [activeScope, currentPage, dataVersion, queryKey]);

  const fallbackFiltered = useMemo(() => {
    const base = activeScope
      ? storeProjects.filter((p) => p.scope?.trim() === activeScope)
      : storeProjects;
    const totalPages = Math.max(1, Math.ceil(base.length / ARCHIVE_PAGE_SIZE));
    const safePage = Math.min(currentPage, totalPages);
    const start = (safePage - 1) * ARCHIVE_PAGE_SIZE;
    return {
      key: queryKey,
      items: base.slice(start, start + ARCHIVE_PAGE_SIZE),
      total: base.length,
      totalPages,
      page: safePage,
    };
  }, [activeScope, currentPage, queryKey, storeProjects]);

  const view = pagedData?.key === queryKey ? pagedData : fallbackFiltered;

  function updateQuery(nextPage: number, nextScope: string, shouldScrollTop = false) {
    const qs = new URLSearchParams();
    if (nextPage > 1) qs.set("page", String(nextPage));
    if (nextScope) qs.set("scope", nextScope);
    const query = qs.toString();
    router.push(href(query ? `/projects?${query}` : "/projects"), { scroll: false });
    if (shouldScrollTop) {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  return (
    <main className="mx-auto max-w-7xl px-6 pt-10 pb-20 sm:px-12">
      <div className="space-y-6 border-b border-border pb-8">
        <Link
          href={href("/")}
          onClick={(e) => {
            if (!e.metaKey && !e.ctrlKey) {
              e.preventDefault();
              transitionNav("/", t("navHome", "HOME"));
            }
          }}
          className="display-mono inline-flex items-center gap-2 text-xs text-muted-foreground uppercase transition-colors hover:text-primary"
        >
          <ArrowLeft className="icon-dir size-4" aria-hidden="true" />
          <span>{t("navHome", "BACK TO HOME")}</span>
        </Link>

        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-2">
            <div
              data-enter
              className="display-mono text-xs tracking-[0.22em] text-primary uppercase"
            >
              {t("completeArchive", "COMPLETE ARCHIVE")} · {String(view.total).padStart(2, "0")} {t("caseStudies", "CASE STUDIES")}
            </div>
            <h1
              data-enter
              className="display-extended text-4xl leading-[0.95] font-black uppercase sm:text-6xl"
            >
              {t("allSelectedWork", "ALL SELECTED WORK")}
            </h1>
          </div>

          <div
            data-enter
            className="inline-flex w-full items-center gap-1 rounded-full border border-border bg-card p-1 sm:w-auto"
          >
            <button
              type="button"
              onClick={() => setLayoutOverride("editorial")}
              aria-pressed={layout === "editorial"}
              className={`display-mono inline-flex flex-1 items-center justify-center gap-1.5 rounded-full px-3.5 py-1.5 text-[11px] font-semibold transition-all duration-200 sm:flex-initial ${
                layout === "editorial"
                  ? "bg-primary text-primary-foreground shadow-[0_0_20px_-5px_var(--primary)]"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <List className="size-3.5" aria-hidden="true" />
              <span>{t("layoutEditorial", "EDITORIAL")}</span>
            </button>
            <button
              type="button"
              onClick={() => setLayoutOverride("bento")}
              aria-pressed={layout === "bento"}
              className={`display-mono inline-flex flex-1 items-center justify-center gap-1.5 rounded-full px-3.5 py-1.5 text-[11px] font-semibold transition-all duration-200 sm:flex-initial ${
                layout === "bento"
                  ? "bg-primary text-primary-foreground shadow-[0_0_20px_-5px_var(--primary)]"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <LayoutGrid className="size-3.5" aria-hidden="true" />
              <span>{t("layoutBento", "BENTO")}</span>
            </button>
          </div>
        </div>

        {scopeItems.length > 1 ? (
          <div
            data-enter
            className="flex flex-nowrap items-center gap-2 overflow-x-auto pt-1 pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0"
          >
            <button
              type="button"
              onMouseEnter={() => prefetchTab(1, "")}
              onFocus={() => prefetchTab(1, "")}
              onClick={() => updateQuery(1, "")}
              aria-pressed={!activeScope}
              className={`display-mono shrink-0 rounded-full border px-3.5 py-1.5 text-[11px] font-semibold whitespace-nowrap transition-all duration-200 ${
                !activeScope
                  ? "border-primary bg-primary text-primary-foreground shadow-[0_0_22px_-6px_var(--primary)]"
                  : "border-border bg-card text-foreground hover:-translate-y-0.5 hover:border-primary/60"
              }`}
            >
              {t("filterAll", "ALL")} ({storeProjects.length})
            </button>
            {scopeItems.map(({ scope, count }) => {
              const active = activeScope === scope;
              return (
                <button
                  key={scope}
                  type="button"
                  onMouseEnter={() => prefetchTab(1, scope)}
                  onFocus={() => prefetchTab(1, scope)}
                  onClick={() => updateQuery(1, scope)}
                  aria-pressed={active}
                  className={`display-mono shrink-0 rounded-full border px-3.5 py-1.5 text-[11px] font-semibold whitespace-nowrap transition-all duration-200 ${
                    active
                      ? "border-primary bg-primary text-primary-foreground shadow-[0_0_22px_-6px_var(--primary)]"
                      : "border-border bg-card text-foreground hover:-translate-y-0.5 hover:border-primary/60"
                  }`}
                >
                  {scope} ({count})
                </button>
              );
            })}
          </div>
        ) : null}
      </div>

      {view.items.length === 0 ? (
        <div className="project-tab-item mt-8 rounded-2xl border border-dashed border-border p-12 text-center text-sm text-muted-foreground">
          {t("noFilterMatch", "No published projects match this filter.")}
        </div>
      ) : layout === "editorial" ? (
        <div
          key={`editorial-${activeScope}-${view.page}`}
          id="projectsContainer"
          className="divide-y divide-border will-change-transform"
        >
          {view.items.map((project, index) => {
            const thumbUrl = project.coverUrl || project.photos[0]?.url || null;
            const showThumb =
              showImagesGlobal && project.showImage && Boolean(thumbUrl);
            const shotCount = Math.max(project.photos.length, 3);
            const projectTitle = loc(project.title);

            return (
              <div
                key={project.id}
                className="project-tab-item"
                style={{ animationDelay: `${index * Math.min(stagger, 65)}ms` }}
              >
                <Link
                  href={href(`/projects/${project.slug}`)}
                  data-cursor={t("openCase", "OPEN CASE ↗")}
                  onClick={(e) => {
                    if (!e.metaKey && !e.ctrlKey) {
                      e.preventDefault();
                      transitionNav(
                        `/projects/${project.slug}`,
                        projectTitle.toUpperCase(),
                      );
                    }
                  }}
                  className="project-row flex items-center justify-between gap-4 py-7 sm:gap-6 sm:py-9"
                >
                  <div className="flex min-w-0 items-baseline gap-4 sm:gap-8">
                    <span className="display-mono shrink-0 text-xs font-bold text-primary sm:text-sm">
                      {project.idx || String(index + 1).padStart(3, "0")}
                    </span>
                    <div className="min-w-0">
                      <h2 className="display-extended text-2xl font-black tracking-tight break-words uppercase sm:text-5xl lg:text-[52px]">
                        {projectTitle}
                      </h2>
                      <div className="display-mono pt-1.5 text-xs text-muted-foreground">
                        {loc(project.category)}
                        {project.stack.length > 0
                          ? ` · ${project.stack.slice(0, 4).join(" · ")}`
                          : ""}
                      </div>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-3 sm:gap-4">
                    {showThumb ? (
                      <div className="project-cover hidden sm:block">
                        <div className="photo-3d-stack">
                          <RemoteImage
                            src={thumbUrl}
                            alt={projectTitle}
                            className="aspect-[16/10] w-full object-cover"
                          />
                        </div>
                      </div>
                    ) : null}
                    <span className="display-mono hidden rounded-full border border-border px-3 py-1 text-[10px] text-muted-foreground lg:inline-block">
                      {shotCount} {t("photos3d", "3D PHOTOS")}
                    </span>
                    <ArrowUpRight
                      className="icon-dir row-arrow size-7 shrink-0 opacity-75 sm:size-9"
                      aria-hidden="true"
                    />
                  </div>
                </Link>
              </div>
            );
          })}
        </div>
      ) : (
        <div
          key={`bento-${activeScope}-${view.page}`}
          id="projectsContainer"
          className="grid grid-cols-1 gap-5 pt-8 will-change-transform md:grid-cols-2 lg:grid-cols-3"
        >
          {view.items.map((project, index) => {
            const thumbUrl = project.coverUrl || project.photos[0]?.url || null;
            const showThumb =
              showImagesGlobal && project.showImage && Boolean(thumbUrl);
            const shotCount = Math.max(project.photos.length, 3);
            const projectTitle = loc(project.title);

            return (
              <div
                key={project.id}
                className="project-tab-item h-full"
                style={{ animationDelay: `${index * Math.min(stagger, 65)}ms` }}
              >
                <TiltCard
                  cursorLabel={t("openCase", "OPEN CASE ↗")}
                  className="h-full rounded-2xl border border-border bg-card"
                >
                  <Link
                    href={href(`/projects/${project.slug}`)}
                    onClick={(e) => {
                      if (!e.metaKey && !e.ctrlKey) {
                        e.preventDefault();
                        transitionNav(
                          `/projects/${project.slug}`,
                          projectTitle.toUpperCase(),
                        );
                      }
                    }}
                    className="flex h-full flex-col justify-between gap-5 p-6"
                  >
                    {showThumb ? (
                      <div className="project-cover-bento aspect-[16/10] w-full">
                        <RemoteImage
                          src={thumbUrl}
                          alt={projectTitle}
                          className="size-full object-cover"
                        />
                      </div>
                    ) : null}
                    <div className="space-y-3">
                      <div className="display-mono flex items-center justify-between text-xs">
                        <span className="font-bold text-primary">
                          {project.idx || String(index + 1).padStart(3, "0")}
                        </span>
                        <span className="rounded-full border border-border px-2.5 py-0.5 text-[10px] text-muted-foreground">
                          {shotCount} {t("shots3d", "3D shots")} →
                        </span>
                      </div>
                      <h2 className="display-extended text-2xl font-black uppercase">
                        {projectTitle}
                      </h2>
                      <div className="display-mono text-[11px] opacity-65">
                        {loc(project.category)}
                      </div>
                      <p className="text-xs leading-relaxed text-muted-foreground">
                        {loc(project.description)}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-1.5 border-t border-border pt-3">
                      {project.stack.slice(0, 4).map((tech) => (
                        <span
                          key={tech}
                          className="rounded border border-border px-2 py-0.5 text-[10px] opacity-85"
                        >
                          {tech}
                        </span>
                      ))}
                    </div>
                  </Link>
                </TiltCard>
              </div>
            );
          })}
        </div>
      )}

      <PaginationBar
        page={view.page}
        totalPages={view.totalPages}
        totalItems={view.total}
        pageSize={ARCHIVE_PAGE_SIZE}
        onPageChange={(nextPage) => updateQuery(nextPage, activeScope, true)}
        className="mt-10 border-t border-border pt-8"
      />
      <PageHydrated />
    </main>
  );
}
