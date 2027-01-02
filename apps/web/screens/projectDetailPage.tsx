"use client";

import {
  ArrowLeft,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  GitBranch,
} from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { Reveal } from "@/components/motion/motionEffects";
import { useTransitionNav } from "@/components/motion/pageTransition";
import { PageHydrated } from "@/components/shared/pageHydrated";
import { RemoteImage } from "@/components/shared/remoteImage";
import { StatusScreen } from "@/components/shared/statusScreen";
import { TiltCard } from "@/components/shared/tiltCard";
import { ApiError, apiRequest } from "@/lib/useApi";
import { useReducedMotion } from "@/lib/useReducedMotion";
import { useLocaleNav } from "@/lib/useLocaleNav";
import { useI18n, usePortfolioStore } from "@/store/portfolioStore";
import type { ProjectData } from "@/types/api";

type ShowcaseMode = "interactive" | "orbit" | "flat";

function buildShowcaseFallbackSvg(
  title: string,
  subtitle: string,
  accent: string,
  shotLabel: string,
): string {
  const safeTitle = title.replace(/[<>&"]/g, "");
  const safeSub = subtitle.replace(/[<>&"]/g, "");
  const safeShot = shotLabel.replace(/[<>&"]/g, "");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 750">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#09090d"/>
        <stop offset="100%" stop-color="#020308"/>
      </linearGradient>
      <radialGradient id="glow" cx="50%" cy="42%" r="55%">
        <stop offset="0%" stop-color="${accent}" stop-opacity="0.32"/>
        <stop offset="100%" stop-color="${accent}" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <rect width="1200" height="750" fill="url(#bg)"/>
    <rect width="1200" height="750" fill="url(#glow)"/>
    <rect x="64" y="64" width="1072" height="622" rx="24" fill="none" stroke="${accent}" stroke-opacity="0.3" stroke-width="2"/>
    <text x="110" y="140" fill="${accent}" font-family="monospace" font-size="22" font-weight="700" letter-spacing="4">${safeShot}</text>
    <text x="110" y="370" fill="#f4f4f5" font-family="Arial Black,sans-serif" font-size="64" font-weight="900">${safeTitle}</text>
    <text x="110" y="430" fill="#a1a1aa" font-family="monospace" font-size="24">${safeSub}</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export function ProjectDetailPage() {
  const params = useParams<{ slug: string }>();
  const slug = typeof params?.slug === "string" ? params.slug : "";

  const projects = usePortfolioStore((s) => s.projects);
  const accent = usePortfolioStore((s) => s.theme?.colors.accent ?? "#FE6601");
  const photoTilt = usePortfolioStore((s) => s.theme?.motion.photoTilt ?? 15);
  const scroll3d = usePortfolioStore((s) => s.theme?.scroll.scroll3d ?? true);
  const scrollPower = usePortfolioStore((s) => s.theme?.scroll.scrollPower ?? 1);
  const transitionNav = useTransitionNav();
  const reducedMotion = useReducedMotion();
  const { href } = useLocaleNav();
  const { direction, loc, t } = useI18n();
  const dataVersion = usePortfolioStore((s) => s.dataVersion);

  const cachedProject = projects.find(
    (p) => p.slug === slug || p.id === slug,
  );
  const [fetched, setFetched] = useState<{
    slug: string;
    project: ProjectData | null;
    notFound: boolean;
    loadError: string | null;
  } | null>(null);
  const [retryTick, setRetryTick] = useState(0);

  const [shotIdx, setShotIdx] = useState(0);
  const [mode, setMode] = useState<ShowcaseMode>("interactive");
  const rigRef = useRef<HTMLDivElement | null>(null);
  const glareRef = useRef<HTMLDivElement | null>(null);
  const swipeStartXRef = useRef<number | null>(null);
  const hoveringRef = useRef(false);

  useEffect(() => {
    if (!slug) return;
    if (cachedProject && dataVersion === 0) return;
    let active = true;
    apiRequest<{ success: true; data: ProjectData }>(`/projects/${slug}`, {
      cache: dataVersion > 0 ? "reload" : "default",
    })
      .then((res) => {
        if (active) {
          setFetched({
            slug,
            project: res.data,
            notFound: false,
            loadError: null,
          });
        }
      })
      .catch((reason: unknown) => {
        if (!active) return;
        const missing = reason instanceof ApiError && reason.status === 404;
        setFetched({
          slug,
          project: null,
          notFound: missing,
          loadError: missing
            ? null
            : reason instanceof Error
              ? reason.message
              : "Could not load this project.",
        });
      });
    return () => {
      active = false;
    };
  }, [cachedProject, dataVersion, retryTick, slug]);

  const project =
    cachedProject ?? (fetched?.slug === slug ? fetched.project : null);
  const isNotFound =
    !cachedProject && fetched?.slug === slug && fetched.notFound;
  const loadError =
    !cachedProject && fetched?.slug === slug ? fetched.loadError : null;

  const shots = useMemo(() => {
    if (!project) return [];
    const list: { label: string; url: string }[] = [];
    if (project.coverUrl) {
      list.push({ label: t("shotOverview", "01 · Overview"), url: project.coverUrl });
    }
    for (const p of project.photos) {
      if (p.url && !list.some((item) => item.url === p.url)) {
        list.push({
          label: p.label || t("shotFallback", "Shot {n}").replace("{n}", String(list.length + 1)),
          url: p.url,
        });
      }
    }
    if (list.length === 0) {
      const titleText = loc(project.title);
      const catText = loc(project.category);
      return [
        {
          label: t("shot1", "01 · Architecture & Hero"),
          url: buildShowcaseFallbackSvg(
            titleText,
            catText,
            accent,
            t("shot1Caption", "SHOT 01 // INTERFACE ARCHITECTURE"),
          ),
        },
        {
          label: t("shot2", "02 · Design System & RTL"),
          url: buildShowcaseFallbackSvg(
            titleText,
            project.stack.slice(0, 4).join(" · ") || catText,
            accent,
            t("shot2Caption", "SHOT 02 // TOKENIZED DESIGN SYSTEM"),
          ),
        },
        {
          label: t("shot3", "03 · Performance & Motion"),
          url: buildShowcaseFallbackSvg(
            titleText,
            project.scope || t("productionPlatform", "Production Platform"),
            accent,
            t("shot3Caption", "SHOT 03 // PRODUCTION DELIVERY"),
          ),
        },
      ];
    }
    return list;
  }, [accent, loc, project, t]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (shots.length <= 1) return;
      const rtl = direction === "rtl";
      if (e.key === "ArrowRight") {
        setShotIdx((idx) => (idx + (rtl ? -1 : 1) + shots.length) % shots.length);
      } else if (e.key === "ArrowLeft") {
        setShotIdx((idx) => (idx + (rtl ? 1 : -1) + shots.length) % shots.length);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [direction, shots.length]);

  // Exact .preview/index.html scroll-driven 3D perspective on #modal3DRig when not hovering
  useEffect(() => {
    if (reducedMotion || mode !== "interactive" || !scroll3d) return;
    const onScroll = () => {
      if (hoveringRef.current) return;
      const rig = rigRef.current;
      if (!rig) return;
      rig.classList.remove("detail-photo-enter");
      const vh = window.innerHeight || 1;
      const r = rig.getBoundingClientRect();
      const mid = (r.top + r.height / 2 - vh * 0.5) / vh;
      rig.style.transform = `perspective(1300px) rotateX(${(-mid * 18 * scrollPower).toFixed(2)}deg) rotateY(${(mid * 22 * scrollPower).toFixed(2)}deg) scale(1.03)`;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [mode, reducedMotion, scroll3d, scrollPower]);

  // Apply resting 3D tilt angle per mode (exact .preview/index.html setModal3DMode)
  useEffect(() => {
    const rig = rigRef.current;
    if (!rig) return;
    if (mode === "flat" || reducedMotion) {
      rig.classList.remove("detail-photo-enter", "modal-3d-orbit");
      rig.style.transform = "none";
    } else if (mode === "orbit") {
      rig.classList.remove("detail-photo-enter");
      rig.style.transform = "";
      rig.classList.add("modal-3d-orbit");
    } else {
      rig.classList.remove("modal-3d-orbit");
      rig.style.transform = `perspective(1300px) rotateX(3deg) rotateY(${(-photoTilt * 0.45).toFixed(1)}deg)`;
    }
  }, [mode, photoTilt, reducedMotion, shotIdx]);

  if (isNotFound) {
    return (
      <>
        <StatusScreen
          code="404"
          title={t("caseNotFound", "Case Study Not Found")}
          description={t(
            "caseNotFoundDesc",
            "This project may have been unpublished or moved to a different slug.",
          )}
        />
        <PageHydrated />
      </>
    );
  }

  if (loadError) {
    return (
      <>
        <StatusScreen
          code="500"
          title={t("apiUnavailable", "Portfolio API Unavailable")}
          description={t(
            loadError.includes("unreachable") ? "apiUnreachable" : "apiLoadError",
            loadError,
          )}
          onRetry={() => {
            setFetched(null);
            setRetryTick((value) => value + 1);
          }}
        />
        <PageHydrated />
      </>
    );
  }

  if (!project) {
    return (
      <main className="mx-auto min-h-[60vh] max-w-7xl px-6 py-14 sm:px-12">
        <PageHydrated />
      </main>
    );
  }

  const safeIdx = shots.length > 0 ? shotIdx % shots.length : 0;
  const prevShot =
    shots.length > 1
      ? shots[(safeIdx - 1 + shots.length) % shots.length]
      : null;
  const activeShot = shots[safeIdx] ?? null;
  const nextShot =
    shots.length > 1 ? shots[(safeIdx + 1) % shots.length] : null;

  const currentIdx = projects.findIndex((p) => p.id === project.id);
  const prevProject =
    projects.length > 1
      ? projects[(currentIdx - 1 + projects.length) % projects.length]
      : null;
  const nextProject =
    projects.length > 1
      ? projects[(currentIdx + 1) % projects.length]
      : null;

  function stepShot(delta: number) {
    if (shots.length <= 1) return;
    setShotIdx((idx) => (idx + delta + shots.length) % shots.length);
  }

  return (
    <main className="mx-auto max-w-7xl">
      <div className="space-y-5 border-b border-border px-6 pt-10 pb-8 sm:px-12">
        <Link
          href={href("/projects")}
          onClick={(e) => {
            if (!e.metaKey && !e.ctrlKey) {
              e.preventDefault();
              transitionNav("/projects", t("allWorkCursor", "ALL WORK"));
            }
          }}
          className="display-mono inline-flex items-center gap-2 text-xs text-muted-foreground uppercase transition-colors hover:text-primary"
        >
          <ArrowLeft className="icon-dir size-4" aria-hidden="true" />
          <span>{t("allProjects", "ALL PROJECTS")}</span>
        </Link>

        <div data-enter className="display-mono flex flex-wrap items-center gap-3 text-xs">
          <span className="rounded-full bg-primary px-3 py-1 font-bold text-primary-foreground">
            {project.idx}
          </span>
          <span className="rounded-full border border-border px-3 py-1 uppercase">
            {loc(project.category)}
          </span>
          <span className="text-muted-foreground">
            {shots.length} {t("interactiveShots", "INTERACTIVE 3D SHOTS")}
          </span>
        </div>

        <h1
          data-enter
          className="display-extended text-4xl leading-[0.95] font-black break-words uppercase sm:text-6xl lg:text-7xl"
        >
          {loc(project.title)}
        </h1>

        <p data-enter className="max-w-3xl text-sm leading-relaxed opacity-80 sm:text-base">
          {loc(project.description)}
        </p>

        <div data-enter className="flex flex-wrap items-center gap-2 pt-1">
          {project.stack.map((tech) => (
            <span
              key={tech}
              className="display-mono rounded-full border border-border bg-card px-3 py-1 text-xs"
            >
              {tech}
            </span>
          ))}
        </div>

        {project.liveUrl || project.repoUrl ? (
          <div className="flex flex-wrap items-center gap-3 pt-2">
            {project.liveUrl ? (
              <a
                href={project.liveUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-xs font-bold text-primary-foreground uppercase hover:brightness-110"
              >
                <span>{t("visitLive", "Visit Live Platform")}</span>
                <ExternalLink className="size-3.5" aria-hidden="true" />
              </a>
            ) : null}
            {project.repoUrl ? (
              <a
                href={project.repoUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-full border border-border px-5 py-2.5 text-xs font-semibold uppercase hover:border-primary"
              >
                <GitBranch className="size-3.5 text-primary" aria-hidden="true" />
                <span>{t("sourceRepo", "Source Repository")}</span>
              </a>
            ) : null}
          </div>
        ) : null}
      </div>

      {activeShot ? (
        <section className="space-y-6 border-b border-border px-6 py-12 sm:px-12">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="display-mono text-xs tracking-[0.22em] text-primary uppercase">
                {t("showcaseKicker", "3D INTERACTIVE SHOWCASE")}
              </div>
              <h2 className="display-extended pt-1 text-2xl font-black uppercase sm:text-3xl">
                {t("galleryTitle", "PROJECT VISUALS & 3D GALLERY")}
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: "interactive", label: t("modeTilt", "3D Cursor Tilt") },
                  { id: "orbit", label: t("modeOrbit", "3D Auto-Orbit") },
                  { id: "flat", label: t("modeFlat", "Flat HD") },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setMode(item.id)}
                  className={`display-mono rounded-full border px-3 py-1.5 text-[11px] font-semibold transition-colors ${
                    mode === item.id
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border text-foreground hover:bg-foreground/8"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div
            id="modal3DViewport"
            data-cursor={t("tilt3dCursor", "TILT 3D ✦")}
            onPointerDown={(e) => {
              swipeStartXRef.current = e.clientX;
            }}
            onPointerUp={(e) => {
              if (swipeStartXRef.current === null) return;
              const delta = e.clientX - swipeStartXRef.current;
              swipeStartXRef.current = null;
              if (Math.abs(delta) > 48) {
                stepShot(delta < 0 ? 1 : -1);
              }
            }}
            onPointerMove={(e) => {
              if (mode !== "interactive" || reducedMotion) return;
              hoveringRef.current = true;
              const rig = rigRef.current;
              if (!rig) return;
              rig.classList.remove("detail-photo-enter");
              const rect = e.currentTarget.getBoundingClientRect();
              const nx = (e.clientX - rect.left) / rect.width;
              const ny = (e.clientY - rect.top) / rect.height;
              const maxT = Math.max(8, photoTilt * 1.4);
              const rx = (0.5 - ny) * maxT;
              const ry = (nx - 0.5) * (maxT * 1.15);
              rig.style.transform = `perspective(1200px) rotateX(${rx.toFixed(1)}deg) rotateY(${ry.toFixed(1)}deg) scale(1.015)`;
              if (glareRef.current) {
                glareRef.current.style.setProperty("--gx", `${(nx * 100).toFixed(1)}%`);
                glareRef.current.style.setProperty("--gy", `${(ny * 100).toFixed(1)}%`);
                glareRef.current.style.opacity = "1";
              }
            }}
            onPointerLeave={() => {
              hoveringRef.current = false;
              swipeStartXRef.current = null;
              if (rigRef.current && mode === "interactive") {
                rigRef.current.style.transform = `perspective(1300px) rotateX(3deg) rotateY(${(-photoTilt * 0.45).toFixed(1)}deg) scale(1)`;
              }
              if (glareRef.current) glareRef.current.style.opacity = "0";
            }}
            className="relative flex min-h-[300px] items-center justify-center overflow-x-clip overflow-y-visible rounded-2xl border border-border bg-card p-4 select-none sm:min-h-[460px] sm:p-10"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 opacity-25"
              style={{
                background:
                  "radial-gradient(circle at 50% 50%, var(--primary), transparent 68%)",
              }}
            />

            {prevShot ? (
              <button
                type="button"
                aria-label={t("prevShot", "Previous shot")}
                onClick={() => stepShot(-1)}
                className="detail-wing-left z-0 -me-10 hidden aspect-[16/10] w-52 shrink-0 overflow-hidden rounded-xl border border-border bg-card opacity-45 shadow-2xl lg:block"
              >
                <RemoteImage
                  src={prevShot.url}
                  alt={prevShot.label}
                  className="size-full object-cover"
                />
              </button>
            ) : null}

            <div
              key={safeIdx}
              id="modal3DRig"
              ref={rigRef}
              onAnimationEnd={() => {
                if (rigRef.current && mode === "interactive") {
                  rigRef.current.classList.remove("detail-photo-enter");
                }
              }}
              className={`modal-3d-rig relative z-10 w-full max-w-3xl overflow-hidden rounded-2xl border border-border bg-card shadow-[0_35px_90px_rgba(0,0,0,0.92)] ${
                mode === "interactive" && !reducedMotion
                  ? "detail-photo-enter"
                  : mode === "orbit" && !reducedMotion
                    ? "modal-3d-orbit"
                    : ""
              }`}
            >
              <RemoteImage
                src={activeShot.url}
                alt={activeShot.label}
                className="block aspect-[16/10] w-full object-cover"
              />
              <div
                ref={glareRef}
                aria-hidden="true"
                className="photo-glare pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-200"
              />
              <div className="display-mono absolute right-2 bottom-2 left-2 flex items-center justify-between gap-2 rounded-lg border border-border bg-card/90 px-2.5 py-1.5 text-[11px] backdrop-blur-md sm:right-3 sm:bottom-3 sm:left-3 sm:rounded-xl sm:px-3.5 sm:py-2 sm:text-xs">
                <span className="truncate font-semibold">
                  {String(safeIdx + 1).padStart(2, "0")} /{" "}
                  {String(shots.length).padStart(2, "0")} · {activeShot.label}
                </span>
                <span className="hidden shrink-0 text-[11px] text-primary sm:inline">
                  {t("galleryHint", "Swipe, press ← / → or move cursor to tilt in 3D")}
                </span>
              </div>
            </div>

            {nextShot ? (
              <button
                type="button"
                aria-label={t("nextShot", "Next shot")}
                onClick={() => stepShot(1)}
                className="detail-wing-right z-0 -ms-10 hidden aspect-[16/10] w-52 shrink-0 overflow-hidden rounded-xl border border-border bg-card opacity-45 shadow-2xl lg:block"
              >
                <RemoteImage
                  src={nextShot.url}
                  alt={nextShot.label}
                  className="size-full object-cover"
                />
              </button>
            ) : null}

            {shots.length > 1 ? (
              <>
                <button
                  type="button"
                  aria-label={t("prevVisual", "Previous visual")}
                  onClick={() => stepShot(-1)}
                  className="absolute top-[44%] start-2 z-20 inline-flex size-8 -translate-y-1/2 items-center justify-center rounded-full border border-border bg-card/90 transition-colors hover:border-primary sm:top-1/2 sm:start-5 sm:size-10"
                >
                  <ChevronLeft className="icon-dir size-4 sm:size-5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-label={t("nextVisual", "Next visual")}
                  onClick={() => stepShot(1)}
                  className="absolute top-[44%] end-2 z-20 inline-flex size-8 -translate-y-1/2 items-center justify-center rounded-full border border-border bg-card/90 transition-colors hover:border-primary sm:top-1/2 sm:end-5 sm:size-10"
                >
                  <ChevronRight className="icon-dir size-4 sm:size-5" aria-hidden="true" />
                </button>
              </>
            ) : null}
          </div>

          {shots.length > 1 ? (
            <div className="flex items-center justify-start gap-2.5 overflow-x-auto py-1 sm:justify-center sm:gap-3">
              {shots.map((shot, idx) => (
                <button
                  key={`${shot.label}-${idx}`}
                  type="button"
                  onClick={() => setShotIdx(idx)}
                  aria-label={t("viewShot", "View {label}").replace("{label}", shot.label)}
                  className={`h-14 w-24 shrink-0 overflow-hidden rounded-lg border transition-all ${
                    idx === safeIdx
                      ? "scale-105 border-primary ring-2 ring-primary/35"
                      : "border-border opacity-60 hover:opacity-100"
                  }`}
                >
                  <RemoteImage
                    src={shot.url}
                    alt={shot.label}
                    className="size-full object-cover"
                  />
                </button>
              ))}
            </div>
          ) : null}
        </section>
      ) : null}

      {project.highlights.length > 0 ? (
        <section className="grid grid-cols-1 gap-8 border-b border-border px-6 py-12 sm:px-12 lg:grid-cols-12">
          <div className="space-y-2 lg:col-span-4">
            <div className="display-mono text-xs tracking-[0.22em] text-primary uppercase">
              {t("architecture", "ARCHITECTURE")}
            </div>
            <h2 className="display-extended text-2xl font-black uppercase sm:text-3xl">
              {t("highlightsTitle", "KEY ENGINEERING HIGHLIGHTS")}
            </h2>
          </div>
          <div className="grid grid-cols-1 gap-3.5 lg:col-span-8">
            {project.highlights.map((item, idx) => (
              <Reveal key={`${idx}-${item}`} delayMs={idx * 60}>
                <div className="flex items-start gap-3 rounded-xl border border-border bg-card p-4 text-sm leading-relaxed">
                  <CheckCircle2
                    className="mt-0.5 size-4 shrink-0 text-primary"
                    aria-hidden="true"
                  />
                  <span>{item}</span>
                </div>
              </Reveal>
            ))}
          </div>
        </section>
      ) : null}

      {prevProject || nextProject ? (
        <div className="px-6 py-12 sm:px-12">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {prevProject ? (
              <TiltCard
                cursorLabel={t("cursorPrevious", "PREVIOUS")}
                className="rounded-2xl border border-border bg-card"
              >
                <Link
                  href={href(`/projects/${prevProject.slug}`)}
                  onClick={(e) => {
                    if (!e.metaKey && !e.ctrlKey) {
                      e.preventDefault();
                      transitionNav(
                        `/projects/${prevProject.slug}`,
                        loc(prevProject.title).toUpperCase(),
                      );
                    }
                  }}
                  className="block space-y-1 p-6 text-start"
                >
                  <div className="display-mono text-[11px] text-muted-foreground">
                    {direction === "rtl" ? "→" : "←"} {t("prevCase", "PREVIOUS CASE STUDY")}
                  </div>
                  <div className="display-extended text-xl font-black uppercase sm:text-2xl">
                    {prevProject.idx} · {loc(prevProject.title)}
                  </div>
                </Link>
              </TiltCard>
            ) : null}

            {nextProject ? (
              <TiltCard
                cursorLabel={t("cursorNextCase", "NEXT CASE")}
                className="rounded-2xl border border-border bg-card"
              >
                <Link
                  href={href(`/projects/${nextProject.slug}`)}
                  onClick={(e) => {
                    if (!e.metaKey && !e.ctrlKey) {
                      e.preventDefault();
                      transitionNav(
                        `/projects/${nextProject.slug}`,
                        loc(nextProject.title).toUpperCase(),
                      );
                    }
                  }}
                  className="block space-y-1 p-6 text-end"
                >
                  <div className="display-mono text-[11px] text-primary">
                    {t("nextCase", "NEXT CASE STUDY")} {direction === "rtl" ? "←" : "→"}
                  </div>
                  <div className="display-extended text-xl font-black uppercase sm:text-2xl">
                    {nextProject.idx} · {loc(nextProject.title)}
                  </div>
                </Link>
              </TiltCard>
            ) : null}
          </div>
        </div>
      ) : null}
      <PageHydrated />
    </main>
  );
}
