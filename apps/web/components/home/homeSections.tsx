"use client";

import {
  ArrowDown,
  ArrowUpRight,
  Box,
  Briefcase,
  Code,
  Cpu,
  Database,
  Download,
  Globe,
  Layers,
  Mail,
  Palette,
  Rocket,
  Shield,
  Sparkles,
  Terminal,
  User,
  Zap,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ContactForm } from "@/components/contact/contactForm";
import { Reveal } from "@/components/motion/motionEffects";
import { useTransitionNav } from "@/components/motion/pageTransition";
import { RemoteImage } from "@/components/shared/remoteImage";
import { TiltCard } from "@/components/shared/tiltCard";
import { Hero3DStage } from "@/components/three/hero3DStage";
import { useReducedMotion } from "@/lib/useReducedMotion";
import { useLocaleNav } from "@/lib/useLocaleNav";
import { useI18n, usePortfolioStore } from "@/store/portfolioStore";
import type { CapabilityItem, ContentSection } from "@/types/api";

const CAPABILITY_ICONS = {
  layers: Layers,
  globe: Globe,
  cpu: Cpu,
  sparkles: Sparkles,
  code: Code,
  shield: Shield,
  rocket: Rocket,
  zap: Zap,
  box: Box,
  database: Database,
  palette: Palette,
  terminal: Terminal,
  briefcase: Briefcase,
  mail: Mail,
  user: User,
} as const;

export const ARSENAL_CARDS = [
  {
    kicker: "01 // FRONTEND & 3D",
    title: "Core & Motion Engines",
    desc: "React 19 · Next.js App Router · Nuxt 4 · Vue 3 · TypeScript · Framer Motion · GSAP · Three.js",
  },
  {
    kicker: "02 // DESIGN SYSTEMS",
    title: "UI & Localization",
    desc: "Tailwind CSS v4 · shadcn/ui · shadcn-vue · Radix UI · Design Tokens · Arabic/English RTL",
  },
  {
    kicker: "03 // STATE & DATA",
    title: "Store & Validation",
    desc: "Zustand · Pinia · Redux Toolkit · TanStack Query & Table · React Hook Form · VeeValidate · Zod",
  },
  {
    kicker: "04 // REAL-TIME & API",
    title: "Security & Backend",
    desc: "JWT · OTP/2FA · RBAC · SignalR · MapLibre GL · Node.js · Express · Mongoose · Docker",
  },
];

export const CAREER_TIMELINE = [
  {
    period: "2025 — PRESENT",
    place: "Cairo, Egypt · Hybrid",
    role: "Front-End Developer — Xyris Digital Solutions",
    current: true,
    summary:
      "Owned frontend architecture and feature delivery across 3+ enterprise applications spanning e-commerce, healthcare, logistics, and internal administration. Built reusable design systems, authentication/RBAC layers, real-time notifications, RTL Arabic/English interfaces, and Docker + Azure DevOps workflows.",
    tags: ["React 19", "Next.js", "Nuxt 4 / Vue 3", "Tailwind v4", "Azure DevOps"],
  },
  {
    period: "12/2024 — 08/2025",
    place: "Remote",
    role: "Front-End Developer — Valkii",
    current: false,
    summary:
      "Engineered customer-facing web applications and business platforms using React, Next.js, and TypeScript. Delivered responsive Arabic/English RTL interfaces, REST API & payment integrations, RBAC guards, and frontend performance optimizations through code splitting, lazy loading, and caching.",
    tags: ["React", "Next.js", "TypeScript", "Payment Gateways"],
  },
  {
    period: "2020 — 2024",
    place: "Tanta, Egypt",
    role: "B.Sc. in Statistics & Mathematics — Tanta University",
    current: false,
    summary:
      "Faculty of Science · Strong analytical, algorithmic, and mathematical foundation supporting complex frontend architectures, 3D geometry, and data-heavy enterprise dashboards.",
    tags: [],
  },
];

function strField(
  section: ContentSection | undefined,
  key: string,
  fallback: string,
): string {
  const val = section?.fields?.[key];
  return typeof val === "string" && val.trim().length > 0 ? val : fallback;
}

function KineticHeadingText({
  text,
  textFx,
  reducedMotion,
}: {
  text: string;
  textFx: string;
  reducedMotion: boolean;
}) {
  if (reducedMotion) return <>{text}</>;
  const fx = textFx.toLowerCase();
  if (fx.includes("shiny")) {
    return <span className="anim-shiny">{text}</span>;
  }
  if (fx.includes("blur")) {
    return (
      <>
        {text.split(" ").map((word, idx) => (
          <span
            key={`${word}-${idx}`}
            className="anim-blur-word me-[0.26em] last:me-0"
            style={{ animationDelay: `${idx * 70}ms` }}
          >
            {word}
          </span>
        ))}
      </>
    );
  }
  if (fx.includes("split") && /^[\x20-\x7E]+$/.test(text)) {
    return (
      <>
        {text.split("").map((ch, idx) => (
          <span
            key={`${ch}-${idx}`}
            className="anim-split-char"
            style={{ animationDelay: `${idx * 26}ms` }}
          >
            {ch === " " ? "\u00A0" : ch}
          </span>
        ))}
      </>
    );
  }
  return <>{text}</>;
}

export function HeroSection({ section }: { section: ContentSection }) {
  const content = usePortfolioStore((s) => s.content);
  const projectsCount = usePortfolioStore((s) => s.projects.length);
  const textFx = usePortfolioStore((s) => s.theme?.motion.textFx ?? "SplitText");
  const resume = usePortfolioStore((s) => s.resume);
  const reducedMotion = useReducedMotion();
  const transitionNav = useTransitionNav();
  const { href } = useLocaleNav();
  const { t } = useI18n();
  const custom = content?.customText ?? {};

  const enWord1 = strField(section, "word1", custom.heroWord1 || "FRONT");
  const enWord1b = strField(section, "word1b", custom.heroWord1b || "END");
  const word1 = t("heroWord1", enWord1);
  const word1b = t("heroWord1b", enWord1b);
  const enLine2 = strField(
    section,
    "line2",
    custom.heroLine2 || "REACT & NEXT.JS",
  );
  const enLine3 = strField(section, "line3", custom.heroLine3 || "ARCHITECT");
  const line2 = t("heroLine2", enLine2);
  const line3 = t("heroLine3", enLine3);
  const enCta = strField(
    section,
    "primaryCta",
    custom.primaryCta || "START A PROJECT",
  );
  const primaryCta = t("heroCta", enCta);
  const enHeroSub =
    custom.heroSub ||
    "Crafting high-performance bilingual Arabic & English enterprise platforms, centralized design systems, and kinetic 3D web experiences using Next.js, React, Nuxt, Vue, TypeScript, Framer Motion, GSAP & Three.js.";
  const heroSub = t("heroSub", enHeroSub);

  return (
    <section
      id="sec-hero"
      data-section-id="hero"
      style={{
        paddingBlock: `${section.paddingY ?? content?.spacing ?? 64}px`,
      }}
      className="relative overflow-hidden border-b border-border px-6 sm:px-12"
    >
      <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
        <div
          id="heroParallaxText"
          className="min-w-0 space-y-3 will-change-transform lg:col-span-8"
        >
          <div data-enter className="display-mono inline-flex max-w-full items-center gap-2 rounded-full border border-border bg-foreground/6 px-3 py-1 text-[11px]">
            <span className="size-1.5 shrink-0 rounded-full bg-primary" />
            <span className="truncate">
              {t(
                "heroBadge",
                "SENIOR FRONT-END ENGINEER · DESIGN SYSTEMS · 3D MOTION",
              )}
            </span>
          </div>

          <div data-enter className="flex flex-wrap items-center gap-3 pt-2 sm:gap-5">
            <h1 className="display-extended flex flex-wrap items-center gap-3 text-4xl leading-[0.92] font-black uppercase sm:gap-5 sm:text-7xl xl:text-[82px]">
              <span id="kineticLine1" className="inline-block will-change-transform">
                <KineticHeadingText
                  text={word1}
                  textFx={textFx}
                  reducedMotion={reducedMotion}
                />
              </span>
              <span
                aria-hidden="true"
                className="inline-block h-2.5 w-14 bg-primary sm:h-3.5 sm:w-24"
              />
              <span id="kineticLine1b" className="inline-block will-change-transform">
                <KineticHeadingText
                  text={word1b}
                  textFx={textFx}
                  reducedMotion={reducedMotion}
                />
              </span>
            </h1>
          </div>

          <div className="display-extended text-3xl leading-[0.95] font-black uppercase opacity-95 sm:text-6xl xl:text-[70px]">
            {line2}
          </div>

          <div className="flex flex-wrap items-center gap-6 pt-1">
            <div className="display-extended text-3xl leading-[0.95] font-black uppercase sm:text-6xl xl:text-[70px]">
              {line3}
            </div>

            <a
              href="#sec-projects"
              aria-label={t("heroScrollAria", "Scroll down to selected projects")}
              className="relative flex size-20 shrink-0 items-center justify-center transition-transform hover:scale-105 sm:size-24"
            >
              <svg
                viewBox="0 0 120 120"
                className="spin-slow size-full opacity-85"
                aria-hidden="true"
              >
                <defs>
                  <path
                    id="scrollCirclePath"
                    d="M 60, 60 m -46.5, 0 a 46.5,46.5 0 1,1 93,0 a 46.5,46.5 0 1,1 -93,0"
                  />
                </defs>
                <text
                  fill="currentColor"
                  fontSize="10.2"
                  letterSpacing="2.85"
                  fontWeight="600"
                >
                  <textPath href="#scrollCirclePath">
                    {t("heroScroll", "SCROLL DOWN")} • {t("heroScroll", "SCROLL DOWN")} •{" "}
                  </textPath>
                </text>
              </svg>
              <ArrowDown
                className="absolute size-5 text-primary"
                aria-hidden="true"
              />
            </a>
          </div>

          <p className="max-w-2xl pt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
            {heroSub}
          </p>

          <div data-enter className="flex flex-wrap items-center gap-3 pt-5">
            <Link
              href={href("/contact")}
              onClick={(e) => {
                if (!e.metaKey && !e.ctrlKey) {
                  e.preventDefault();
                  transitionNav("/contact", t("navContact", "CONTACT"));
                }
              }}
              className="magnetic-btn inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3 text-xs font-bold tracking-wider text-primary-foreground uppercase transition-all hover:brightness-110"
            >
              <span>{primaryCta}</span>
              <ArrowUpRight className="icon-dir size-3.5" aria-hidden="true" />
            </Link>
            <a
              href="#sec-projects"
              className="magnetic-btn rounded-full border border-border px-6 py-3 text-xs font-semibold tracking-wider uppercase transition-colors hover:bg-foreground/8"
            >
              {t("exploreCases", "EXPLORE CASE STUDIES")} ({Math.max(projectsCount, 6)})
            </a>
            {resume?.url ? (
              <a
                href={resume.url}
                target="_blank"
                rel="noreferrer"
                download={resume.originalName}
                className="inline-flex items-center gap-1.5 rounded-full border border-border px-5 py-3 text-xs font-semibold tracking-wider uppercase transition-colors hover:border-primary hover:text-primary"
              >
                <Download className="size-3.5 text-primary" aria-hidden="true" />
                <span>{t("footerResume", "Résumé")}</span>
              </a>
            ) : null}
          </div>
        </div>

        <div
          id="heroParallax3d"
          className="will-change-transform lg:col-span-4"
        >
          <Hero3DStage />
        </div>
      </div>
    </section>
  );
}

function CountUpValue({
  target,
  pad = 0,
  suffix = "",
}: {
  target: number;
  pad?: number;
  suffix?: string;
}) {
  const countUpOn = usePortfolioStore((s) => s.theme?.motion.countUp ?? true);
  const reducedMotion = useReducedMotion();
  const ref = useRef<HTMLSpanElement | null>(null);
  const [val, setVal] = useState(target);
  const startedRef = useRef(false);

  useEffect(() => {
    if (!countUpOn || reducedMotion) return;
    const node = ref.current;
    if (!node) return;
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && !startedRef.current) {
          startedRef.current = true;
          const start = performance.now();
          const dur = 950;
          const step = (now: number) => {
            const p = Math.min(1, (now - start) / dur);
            const eased = 1 - Math.pow(1 - p, 3);
            setVal(Math.round(eased * target));
            if (p < 1) window.requestAnimationFrame(step);
          };
          window.requestAnimationFrame(step);
          obs.disconnect();
        }
      },
      { threshold: 0.25 },
    );
    obs.observe(node);
    return () => obs.disconnect();
  }, [countUpOn, reducedMotion, target]);

  const text = pad > 0 ? String(val).padStart(pad, "0") : String(val);
  return (
    <span ref={ref} className="tabular-nums">
      {text}
      {suffix}
    </span>
  );
}

function WordHighlightHeading({ text }: { text: string }) {
  const wordHighlight = usePortfolioStore(
    (s) => s.theme?.motion.wordHighlight ?? true,
  );
  const reducedMotion = useReducedMotion();
  const words = text.split(/\s+/).filter(Boolean);

  if (!wordHighlight || reducedMotion) {
    return (
      <h2 className="display-extended text-3xl leading-[1.02] font-black break-words uppercase sm:text-5xl">
        {text}
      </h2>
    );
  }

  return (
    <h2 className="wh-target display-extended text-3xl leading-[1.02] font-black break-words uppercase sm:text-5xl">
      {words.map((word, idx) => (
        <span
          key={`${word}-${idx}`}
          suppressHydrationWarning
          className={`wh-word me-[0.26em] inline-block transition-opacity duration-300 last:me-0 ${
            idx >= words.length - 2 ? "text-primary" : ""
          }`}
        >
          {word}
        </span>
      ))}
    </h2>
  );
}

export function MarqueeSection({ section }: { section: ContentSection }) {
  const content = usePortfolioStore((s) => s.content);
  const projectsCount = usePortfolioStore((s) => s.projects.length);
  const scrollMarquee = usePortfolioStore(
    (s) => s.theme?.scroll.scrollMarquee ?? true,
  );
  const { t } = useI18n();

  const enKicker = strField(section, "kicker", "ENGINEERING PHILOSOPHY");
  const enStatement = strField(
    section,
    "statement",
    "PRECISION ARCHITECTURE MEETS KINETIC CRAFT.",
  );
  const kicker = t("philKicker", enKicker);
  const statement = t("philTitle", enStatement);
  const enBody =
    "From high-volume B2B/B2C e-commerce checkouts and real-time fleet maps to multilingual RBAC admin portals, I turn complex business workflows into fast, maintainable, unforgettable interfaces.";
  const body = t("philBody", enBody);

  const rowA = [
    "NEXT.JS",
    "REACT 19",
    "TYPESCRIPT",
    "THREE.JS",
    "GSAP",
    "SHADCN/UI",
    "NUXT 4",
  ];
  const rowB = [
    "TAILWIND V4",
    t("marqueeRtl", "BILINGUAL RTL"),
    t("marqueeTokens", "DESIGN TOKENS"),
    "FRAMER MOTION",
    "MAPLIBRE GL",
    "SIGNALR",
  ];

  return (
    <section
      id={`sec-${section.id}`}
      data-section-id={section.id}
      className="overflow-x-clip border-b border-border"
    >
      <div
        dir="ltr"
        className="space-y-2 overflow-hidden border-b border-border py-7"
      >
        <div
          className={`display-extended text-4xl font-black whitespace-nowrap uppercase sm:text-6xl ${
            scrollMarquee ? "marquee-track gap-8" : "flex flex-wrap gap-6 px-6"
          }`}
        >
          {[...rowA, ...rowA].map((item, idx) => (
            <span key={`a-${idx}`} className="inline-flex items-center gap-6">
              <span>{item}</span>
              <span className="text-primary" aria-hidden="true">
                ✦
              </span>
            </span>
          ))}
        </div>

        <div
          className={`display-extended marquee-outline text-4xl font-black whitespace-nowrap uppercase sm:text-6xl ${
            scrollMarquee
              ? "marquee-track-reverse gap-8"
              : "flex flex-wrap gap-6 px-6"
          }`}
        >
          {[...rowB, ...rowB].map((item, idx) => (
            <span key={`b-${idx}`} className="inline-flex items-center gap-6">
              <span>{item}</span>
              <span aria-hidden="true">·</span>
            </span>
          ))}
        </div>
      </div>

      <div
        style={{
          paddingBlock: `${section.paddingY ?? content?.spacing ?? 64}px`,
        }}
        className="grid grid-cols-1 items-center gap-8 px-6 sm:px-12 lg:grid-cols-12"
      >
        <Reveal className="min-w-0 space-y-3 lg:col-span-6">
          <div className="display-mono text-xs tracking-[0.22em] text-primary uppercase">
            {kicker}
          </div>
          <WordHighlightHeading text={statement} />
          <p className="text-sm leading-relaxed text-muted-foreground">
            {body}
          </p>
        </Reveal>

        <Reveal
          delayMs={80}
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-6"
        >
          <TiltCard className="rounded-xl border border-border bg-card p-5">
            <div className="display-extended text-3xl font-black text-primary sm:text-4xl">
              <CountUpValue target={Math.max(projectsCount, 6)} pad={2} suffix="+" />
            </div>
            <div className="pt-1 text-xs font-semibold tracking-wider uppercase">
              {t("statPlatforms", "Production Platforms")}
            </div>
            <div className="pt-1 text-[11px] text-muted-foreground">
              {t(
                "statPlatformsSub",
                "E-Commerce, Healthcare, Logistics & Internal Portals",
              )}
            </div>
          </TiltCard>

          <TiltCard className="rounded-xl border border-border bg-card p-5">
            <div className="display-extended text-3xl font-black sm:text-4xl">
              AR/EN
            </div>
            <div className="pt-1 text-xs font-semibold tracking-wider uppercase">
              {t("statRtl", "Native RTL & Multi-Lang")}
            </div>
            <div className="pt-1 text-[11px] text-muted-foreground">
              {t(
                "statRtlSub",
                "Arabic, English & French pixel-exact mirrored UI",
              )}
            </div>
          </TiltCard>

          <TiltCard className="rounded-xl border border-border bg-card p-5">
            <div className="display-extended text-3xl font-black sm:text-4xl">
              <CountUpValue target={100} suffix="%" />
            </div>
            <div className="pt-1 text-xs font-semibold tracking-wider uppercase">
              {t("statTokens", "Tokenized Systems")}
            </div>
            <div className="pt-1 text-[11px] text-muted-foreground">
              {t(
                "statTokensSub",
                "Tailwind v4, shadcn/ui, shadcn-vue & Reusable Kits",
              )}
            </div>
          </TiltCard>

          <TiltCard className="rounded-xl border border-border bg-card p-5">
            <div className="display-extended text-3xl font-black text-primary sm:text-4xl">
              <CountUpValue target={60} suffix="fps" />
            </div>
            <div className="pt-1 text-xs font-semibold tracking-wider uppercase">
              {t("statMotion", "Motion & Performance")}
            </div>
            <div className="pt-1 text-[11px] text-muted-foreground">
              {t("statMotionSub", "Code splitting, caching, SSR, GSAP & Three.js")}
            </div>
          </TiltCard>
        </Reveal>
      </div>
    </section>
  );
}

export function ProjectsSection({ section }: { section: ContentSection }) {
  const content = usePortfolioStore((s) => s.content);
  const projects = usePortfolioStore((s) => s.projects);
  const theme = usePortfolioStore((s) => s.theme);
  const transitionNav = useTransitionNav();
  const { href } = useLocaleNav();
  const { loc, t } = useI18n();

  const enTitle = strField(section, "title", "SELECTED WORK");
  const title = t("projectsBigTitle", enTitle);
  const enSideNote = strField(
    section,
    "sideNote",
    `(0${projects.length}) case studies · 2024 — 2026`,
  );
  const sideNote =
    t("projectsSideNote", enSideNote);
  const layout = theme?.motion.projectLayout ?? "editorial";
  const showImagesGlobal = theme?.scene3d.showProjectImages ?? true;
  const stagger = theme?.motion.srStagger ?? 65;
  const isEditorial = layout === "editorial";
  const featuredLimit = isEditorial ? 4 : 3;
  const visibleProjects = projects.slice(0, featuredLimit);

  return (
    <section
      id="sec-projects"
      data-section-id="projects"
      style={{
        paddingBlock: `${section.paddingY ?? content?.spacing ?? 64}px`,
      }}
      className="border-b border-border px-6 sm:px-12"
    >
      <Reveal className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-6">
        <div>
          <div className="display-mono text-xs tracking-[0.22em] text-primary uppercase">
            {t("portfolioIndex", "PORTFOLIO INDEX")} (001 — {String(Math.max(projects.length, 1)).padStart(3, "0")})
          </div>
          <h2 className="display-extended pt-1 text-3xl font-black uppercase sm:text-5xl">
            {title}
          </h2>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <p className="display-mono text-xs text-muted-foreground">{sideNote}</p>
          <Link
            href={href("/projects")}
            data-cursor={t("allWorkCursor", "ALL WORK")}
            onClick={(e) => {
              if (!e.metaKey && !e.ctrlKey) {
                e.preventDefault();
                transitionNav("/projects", t("allWorkCursor", "ALL WORK"));
              }
            }}
            className="display-mono inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3.5 py-1.5 text-[11px] font-semibold uppercase transition-colors hover:border-primary hover:text-primary"
          >
            <span>{t("seeAllWork", "SEE ALL WORK")}</span>
            <ArrowUpRight className="icon-dir size-3.5" aria-hidden="true" />
          </Link>
        </div>
      </Reveal>

      {projects.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-dashed border-border p-12 text-center text-sm text-muted-foreground">
          {t("noProjects", "No published case studies yet.")}
        </div>
      ) : isEditorial ? (
        <div id="projectsContainer" className="divide-y divide-border will-change-transform">
          {visibleProjects.map((project, index) => {
            const thumbUrl = project.coverUrl || project.photos[0]?.url || null;
            const showThumb =
              showImagesGlobal && project.showImage && Boolean(thumbUrl);
            const shotCount = Math.max(project.photos.length, 3);
            const projectTitle = loc(project.title);

            return (
              <Reveal key={project.id} delayMs={index * stagger}>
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
                      {project.idx || `00${index + 1}`}
                    </span>
                    <div className="min-w-0">
                      <h3 className="display-extended text-2xl font-black tracking-tight break-words uppercase sm:text-5xl lg:text-[52px]">
                        {projectTitle}
                      </h3>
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
                    <svg
                      className="row-arrow size-8 shrink-0 opacity-75 sm:size-10"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.6"
                      aria-hidden="true"
                    >
                      <path d="M5 4v10a2 2 0 0 0 2 2h12M15 12l4 4-4 4" />
                    </svg>
                  </div>
                </Link>
              </Reveal>
            );
          })}
        </div>
      ) : (
        <div id="projectsContainer" className="grid grid-cols-1 gap-5 pt-6 will-change-transform md:grid-cols-2 lg:grid-cols-3">
          {visibleProjects.map((project, index) => {
            const thumbUrl = project.coverUrl || project.photos[0]?.url || null;
            const showThumb =
              showImagesGlobal && project.showImage && Boolean(thumbUrl);
            const shotCount = Math.max(project.photos.length, 3);
            const projectTitle = loc(project.title);

            return (
              <Reveal key={project.id} delayMs={index * stagger}>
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
                          {project.idx || `00${index + 1}`}
                        </span>
                        <span className="rounded-full border border-border px-2.5 py-0.5 text-[10px] text-muted-foreground">
                          {shotCount} {t("shots3d", "3D shots")} →
                        </span>
                      </div>
                      <h3 className="display-extended text-2xl font-black uppercase">
                        {projectTitle}
                      </h3>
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
              </Reveal>
            );
          })}
        </div>
      )}

      {projects.length > 0 ? (
        <div className="mt-8 flex flex-col items-center justify-center gap-4 border-t border-border pt-6 text-center sm:flex-row sm:justify-between sm:text-start">
          <div className="display-mono text-[11px] tracking-[0.16em] text-muted-foreground uppercase">
            {t("featuredCount", "FEATURED {shown} OF {total} CASE STUDIES")
              .replace("{shown}", String(visibleProjects.length).padStart(2, "0"))
              .replace("{total}", String(projects.length).padStart(2, "0"))}
          </div>
          <div className="beam-wrap w-full sm:w-auto">
            <Link
              href={href("/projects")}
              data-cursor={t("allWorkCursor", "ALL WORK")}
              onClick={(e) => {
                if (!e.metaKey && !e.ctrlKey) {
                  e.preventDefault();
                  transitionNav("/projects", t("allWorkCursor", "ALL WORK"));
                }
              }}
              className="beam-inner magnetic-btn display-mono inline-flex w-full items-center justify-center gap-2 px-5 py-2.5 text-xs font-bold tracking-widest uppercase transition-colors hover:text-primary sm:w-auto"
            >
              <span>
                {t("seeAllWork", "SEE ALL WORK")} ({String(projects.length).padStart(2, "0")})
              </span>
              <ArrowUpRight className="icon-dir size-4 text-primary" aria-hidden="true" />
            </Link>
          </div>
        </div>
      ) : null}
    </section>
  );
}

export function CapabilitiesSection({ section }: { section: ContentSection }) {
  const content = usePortfolioStore((s) => s.content);
  const stagger = usePortfolioStore((s) => s.theme?.motion.srStagger ?? 70);
  const { t } = useI18n();
  const capabilities = content?.capabilities ?? [];

  if (capabilities.length === 0) return null;

  const enKicker = strField(section, "kicker", "WHAT I ENGINEER");
  const kicker = t("capKicker", enKicker);
  const enTitle = strField(section, "title", "CAPABILITIES");
  const title = t("capBigTitle", enTitle);

  return (
    <section
      id="sec-capabilities"
      data-section-id="capabilities"
      style={{
        paddingBlock: `${section.paddingY ?? content?.spacing ?? 64}px`,
      }}
      className="border-b border-border px-6 sm:px-12"
    >
      <Reveal className="flex flex-wrap items-end justify-between gap-4 pb-8">
        <div>
          <div className="display-mono text-xs tracking-[0.22em] text-primary uppercase">
            {kicker}
          </div>
          <h2 className="display-extended pt-1 text-3xl font-black uppercase sm:text-5xl">
            {title}
          </h2>
        </div>
        <p className="max-w-md text-sm text-muted-foreground">
          {t(
            "capIntro",
            "Four engineering pillars I bring to every product, from architecture to motion.",
          )}
        </p>
      </Reveal>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {capabilities.map((cap: CapabilityItem, idx: number) => {
          const iconKey =
            cap.iconVal?.toLowerCase() as keyof typeof CAPABILITY_ICONS;
          const IconComp = CAPABILITY_ICONS[iconKey] ?? Sparkles;

          return (
            <Reveal key={`${cap.title}-${idx}`} delayMs={idx * stagger}>
              <TiltCard className="flex h-full flex-col justify-between gap-4 rounded-2xl border border-border bg-card p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="inline-flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border bg-foreground/6 text-primary">
                    {cap.iconType === "image" && cap.iconVal ? (
                      <RemoteImage
                        src={cap.iconVal}
                        alt={cap.title}
                        className="size-7 object-contain"
                      />
                    ) : (
                      <IconComp className="size-5" aria-hidden="true" />
                    )}
                  </div>
                  {cap.tags.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5">
                      {cap.tags.map((tag) => (
                        <span
                          key={tag}
                          className="display-mono rounded border border-border px-2 py-0.5 text-[10px] opacity-80"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  ) : null}
                </div>
                <div className="space-y-1.5">
                  <h3 className="text-lg font-bold">
                    {t(`cap${idx + 1}Title`, cap.title)}
                  </h3>
                  <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
                    {t(`cap${idx + 1}Desc`, cap.desc)}
                  </p>
                </div>
              </TiltCard>
            </Reveal>
          );
        })}
      </div>
    </section>
  );
}

export function ArsenalSection({ section }: { section: ContentSection }) {
  const content = usePortfolioStore((s) => s.content);
  const stagger = usePortfolioStore((s) => s.theme?.motion.srStagger ?? 70);
  const { t } = useI18n();

  const enKicker = strField(section, "kicker", "FULL STACK & MOTION ECOSYSTEM");
  const kicker = t("arsenalKicker", enKicker);
  const enTitle = strField(section, "title", "TECHNICAL ARSENAL");
  const title = t("arsenalBigTitle", enTitle);

  return (
    <section
      id="sec-arsenal"
      data-section-id="arsenal"
      style={{
        paddingBlock: `${section.paddingY ?? content?.spacing ?? 64}px`,
      }}
      className="border-b border-border px-6 sm:px-12"
    >
      <Reveal className="flex flex-wrap items-end justify-between gap-4 pb-8">
        <div>
          <div className="display-mono text-xs tracking-[0.22em] text-primary uppercase">
            {kicker}
          </div>
          <h2 className="display-extended pt-1 text-3xl font-black uppercase sm:text-5xl">
            {title}
          </h2>
        </div>
        <div className="display-mono text-xs text-muted-foreground">
          {t("arsenalNote", "PRODUCTION-TESTED ACROSS 6+ ENTERPRISE PLATFORMS")}
        </div>
      </Reveal>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {ARSENAL_CARDS.map((card, idx) => (
          <Reveal key={card.kicker} delayMs={idx * stagger}>
            <TiltCard className="h-full space-y-2.5 rounded-2xl border border-border bg-card p-5">
              <div className="display-mono text-xs font-bold text-primary">
                {t(`arsenal${idx + 1}Kicker`, card.kicker)}
              </div>
              <div className="text-sm font-bold">
                {t(`arsenal${idx + 1}Title`, card.title)}
              </div>
              <p className="text-xs leading-relaxed text-muted-foreground">
                {t(`arsenal${idx + 1}Desc`, card.desc)}
              </p>
            </TiltCard>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

export function ExperienceSection({ section }: { section: ContentSection }) {
  const content = usePortfolioStore((s) => s.content);
  const stagger = usePortfolioStore((s) => s.theme?.motion.srStagger ?? 70);
  const { t } = useI18n();

  const enTitle = strField(section, "title", "CAREER TIMELINE");
  const title = t("expBigTitle", enTitle);
  const enBadge = strField(section, "currentRoleBadge", "CURRENT ROLE");
  const currentBadge = t("currentRole", enBadge);

  return (
    <section
      id="sec-experience"
      data-section-id="experience"
      style={{
        paddingBlock: `${section.paddingY ?? content?.spacing ?? 64}px`,
      }}
      className="border-b border-border px-6 sm:px-12"
    >
      <Reveal className="pb-8">
        <div className="display-mono text-xs tracking-[0.22em] text-primary uppercase">
          {t("expKicker", "EXPERIENCE & BACKGROUND")}
        </div>
        <h2 className="display-extended pt-1 text-3xl font-black uppercase sm:text-5xl">
          {title}
        </h2>
      </Reveal>

      <div className="space-y-4">
        {CAREER_TIMELINE.map((item, idx) => (
          <Reveal key={item.period} delayMs={idx * stagger}>
            <TiltCard className="grid grid-cols-1 items-start gap-4 rounded-2xl border border-border bg-card p-6 md:grid-cols-12">
              <div className="space-y-1 md:col-span-3">
                <div
                  className={`display-mono text-xs font-bold ${
                    item.tags.length > 0 ? "text-primary" : "opacity-65"
                  }`}
                >
                  {t(`career${idx + 1}Period`, item.period)}
                </div>
                <div className="text-xs text-muted-foreground">
                  {t(`career${idx + 1}Place`, item.place)}
                </div>
              </div>
              <div className="space-y-2 md:col-span-9">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-lg font-bold break-words sm:text-xl">
                    {t(`career${idx + 1}Role`, item.role)}
                  </h3>
                  {item.current ? (
                    <span className="display-mono rounded-full border border-border px-2.5 py-0.5 text-[11px]">
                      {currentBadge}
                    </span>
                  ) : null}
                </div>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {t(`career${idx + 1}Summary`, item.summary)}
                </p>
                {item.tags.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {item.tags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded bg-foreground/6 px-2 py-0.5 text-[11px]"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                ) : null}
              </div>
            </TiltCard>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

export function HomeContactSection({ section }: { section: ContentSection }) {
  const content = usePortfolioStore((s) => s.content);
  const { t } = useI18n();
  const reducedMotion = useReducedMotion();
  const pageEnter = usePortfolioStore(
    (s) => s.theme?.motion.pageEnter ?? "depth",
  );
  const sectionRef = useRef<HTMLElement | null>(null);
  const custom = content?.customText ?? {};
  const links = content?.links;

  const enHeading = strField(
    section,
    "heading",
    custom.contactTitle || "LET'S BUILD SOMETHING BOLD.",
  );
  const heading = t("contactTitle", enHeading);

  const email = links?.email || "abdelrahmanessam99b@gmail.com";
  const phone = links?.phone || "+966 55 941 7201";
  const whatsapp = links?.whatsapp || "https://wa.me/966559417201";
  const location =
    links?.location || "Al-Falah District, Riyadh, KSA · Cairo, EG";

  useEffect(() => {
    const node = sectionRef.current;
    if (!node) return;
    if (reducedMotion || pageEnter === "none") {
      node.classList.remove("pe-init", "pe-run");
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        node.setAttribute("data-pe", pageEnter);
        node.classList.remove("pe-run");
        node.classList.add("pe-init");
        window.requestAnimationFrame(() => {
          window.requestAnimationFrame(() => {
            node.classList.remove("pe-init");
            node.classList.add("pe-run");
          });
        });
        window.setTimeout(() => {
          node.classList.remove("pe-run", "pe-init");
        }, 1050);
        observer.disconnect();
      },
      { threshold: 0.18 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [pageEnter, reducedMotion]);

  return (
    <section
      ref={sectionRef}
      id="sec-contact"
      data-section-id="contact"
      style={{
        paddingBlock: `${section.paddingY ?? content?.spacing ?? 64}px`,
      }}
      className="border-b border-border px-6 sm:px-12"
    >
      <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12">
        <div data-enter className="min-w-0 space-y-6 lg:col-span-5">
          <div className="space-y-3">
            <div className="display-mono inline-flex items-center gap-2 text-xs tracking-[0.2em] text-primary uppercase">
              <span className="pulse-dot size-2 rounded-full bg-primary" />
              <span>{t("getInTouch", "GET IN TOUCH")}</span>
            </div>
            <h2 className="display-extended text-3xl leading-[0.98] font-black break-words uppercase sm:text-5xl">
              {heading}
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground">
              {t(
                "contactIntro",
                "Have a Next.js platform, enterprise admin portal, or interactive 3D web experience in mind? Send a message directly — it lands straight in the Admin Messages Inbox.",
              )}
            </p>
          </div>

          <div className="space-y-2.5 pt-2">
            <TiltCard maxTilt={8} className="rounded-xl border border-border bg-card">
              <a
                href={`mailto:${email}`}
                className="flex items-center justify-between p-3.5 text-xs transition-colors hover:border-primary"
              >
                <div className="min-w-0">
                  <div className="display-mono text-[11px] text-muted-foreground">
                    {t("labelEmail", "EMAIL")}
                  </div>
                  <div dir="ltr" className="bidi-ltr truncate pt-0.5 font-semibold">{email}</div>
                </div>
                <ArrowUpRight
                  className="icon-dir size-4 shrink-0 text-primary"
                  aria-hidden="true"
                />
              </a>
            </TiltCard>

            <TiltCard maxTilt={8} className="rounded-xl border border-border bg-card">
              <a
                href={whatsapp}
                target="_blank"
                rel="noreferrer"
                className="flex items-center justify-between p-3.5 text-xs transition-colors hover:border-primary"
              >
                <div>
                  <div className="display-mono text-[11px] text-muted-foreground">
                    {t("labelPhone", "PHONE / WHATSAPP")}
                  </div>
                  <div dir="ltr" className="bidi-ltr pt-0.5 font-semibold">{phone}</div>
                </div>
                <ArrowUpRight
                  className="icon-dir size-4 shrink-0 text-primary"
                  aria-hidden="true"
                />
              </a>
            </TiltCard>

            <TiltCard maxTilt={8} className="rounded-xl border border-border bg-card">
              <div className="flex items-center justify-between p-3.5 text-xs">
                <div>
                  <div className="display-mono text-[11px] text-muted-foreground">
                    {t("labelLocation", "LOCATION")}
                  </div>
                  <div className="pt-0.5 font-semibold">{location}</div>
                </div>
                <span className="display-mono opacity-55">GMT+3</span>
              </div>
            </TiltCard>
          </div>
        </div>

        <div data-enter className="lg:col-span-7">
          <ContactForm idPrefix="home-contact" />
        </div>
      </div>
    </section>
  );
}
