"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { useTransitionNav } from "@/components/motion/pageTransition";
import { BrandLogo } from "@/components/shared/brandLogo";
import { useLocaleNav } from "@/lib/useLocaleNav";
import { useI18n, usePortfolioStore } from "@/store/portfolioStore";

const subscribeNoop = () => () => {};
const getClientYear = () => new Date().getFullYear();
const getServerYear = () => 2026;

export function Footer() {
  const { path, href } = useLocaleNav();
  const transitionNav = useTransitionNav();
  const content = usePortfolioStore((s) => s.content);
  const logoUrl = usePortfolioStore((s) => s.logoUrl);
  const resume = usePortfolioStore((s) => s.resume);
  const { t } = useI18n();
  const year = useSyncExternalStore(subscribeNoop, getClientYear, getServerYear);

  const footerSection = content?.sections.find((sec) => sec.id === "footer");
  if (content && !footerSection) {
    return null;
  }

  const fields = footerSection?.fields ?? {};
  const enLine1 =
    typeof fields.line1 === "string" && fields.line1.trim()
      ? fields.line1
      : "Feel free to say Hi!";
  const line1 = t("footerHi", enLine1);
  const textMe = t("footerTextMe", "Text-me");
  const resumePrompt = t(
    "footerResumePrompt",
    "If you'd like to chew the fat check my",
  );
  const resumeLabel = t("footerResume", "Resume");

  const links = content?.links;
  const custom = content?.customText ?? {};
  const brandPart1 = custom.brandPart1 || "ABD";
  const brandPart2 = custom.brandPart2 || "ELRAHMAN";
  const githubHref =
    links?.github && links.github.trim()
      ? links.github
      : "https://github.com/abdelrahmanessam97";
  const linkedinHref =
    links?.linkedin && links.linkedin.trim()
      ? links.linkedin
      : "https://www.linkedin.com/in/abd-elrahman-essam-mohamed-57b2082b8/";

  const isAbout = path === "/about";
  const portalHref = isAbout ? "/#sec-projects" : "/about";
  const portalTransitionLabel = isAbout
    ? t("projectsBigTitle", "SELECTED WORK")
    : t("navAbout", "ABOUT ME");
  const portalKicker = isAbout
    ? t("footerExplore", "EXPLORE CASE STUDIES")
    : t("footerContinue", "CONTINUE THE STORY · NEXT PAGE");
  const portalTitle = isAbout
    ? t("footerProjectsTitle", "01 / SELECTED PROJECTS (001 — 006)")
    : t("footerAboutTitle", "02 / ABOUT ME & FULL STORY");
  const portalBtn = isAbout
    ? `${t("footerViewWork", "VIEW 3D WORK")} →`
    : `${t("footerExploreBtn", "EXPLORE")} →`;

  return (
    <footer
      data-section-id="footer"
      className="mx-auto w-full max-w-7xl space-y-8 border-t border-border px-4 pt-10 pb-28 sm:px-8 sm:pt-12 lg:px-12"
    >
      <div className="space-y-2.5">
        <div className="text-xl leading-snug font-light sm:text-3xl lg:text-4xl">
          <span>{line1}</span>{" "}
          <Link
            href={href("/contact")}
            onClick={(e) => {
              if (path !== "/contact" && !e.metaKey && !e.ctrlKey) {
                e.preventDefault();
                transitionNav("/contact", t("navContact", "CONTACT"));
              }
            }}
            className="inline-block font-medium text-primary underline decoration-1 underline-offset-8 transition-opacity hover:opacity-85"
          >
            {textMe}
          </Link>
        </div>

        <div className="text-xl leading-snug font-light opacity-80 sm:text-3xl lg:text-4xl">
          <span>{resumePrompt}</span>{" "}
          {resume?.url ? (
            <a
              href={resume.url}
              target="_blank"
              rel="noreferrer"
              download={resume.originalName}
              className="inline-block font-medium underline decoration-1 underline-offset-8 transition-colors hover:text-primary"
            >
              {resumeLabel}
            </a>
          ) : (
            <Link
              href={href("/about")}
              className="inline-block font-medium underline decoration-1 underline-offset-8 transition-colors hover:text-primary"
            >
              {resumeLabel}
            </Link>
          )}
        </div>
      </div>

      <Link
        href={href(portalHref)}
        data-cursor={isAbout ? t("viewWorkCursor", "VIEW WORK ↗") : t("openAboutCursor", "OPEN ABOUT ↗")}
        onClick={(e) => {
          if (!isAbout && !e.metaKey && !e.ctrlKey) {
            e.preventDefault();
            transitionNav("/about", portalTransitionLabel);
          }
        }}
        className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border bg-card p-5 transition-colors hover:border-primary sm:p-7"
      >
        <div className="min-w-0">
          <div className="display-mono text-[10px] tracking-[0.2em] text-primary uppercase sm:text-[11px]">
            {portalKicker}
          </div>
          <div className="display-extended pt-1 text-xl font-black uppercase sm:text-2xl lg:text-3xl">
            {portalTitle}
          </div>
        </div>
        <span className="display-mono ms-auto inline-flex shrink-0 items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-xs font-bold text-primary-foreground">
          {portalBtn}
        </span>
      </Link>

      <div className="display-mono flex flex-col items-start gap-4 border-t border-border pt-6 text-xs tracking-widest lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-3">
          <BrandLogo logoUrl={logoUrl} size="sm" />
          <div dir="ltr" className="bidi-ltr display-extended text-xs font-black tracking-wider uppercase">
            <span>{brandPart1} </span>
            <span className="text-primary">{brandPart2}</span>
          </div>
        </div>

        <div className="flex w-full flex-nowrap items-center justify-between gap-2 lg:w-auto lg:flex-1 lg:ps-8">
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-3">
            <a
              href={githubHref}
              target="_blank"
              rel="noreferrer"
              data-cursor="GITHUB ↗"
              className="rounded-full border border-border px-2.5 py-1 text-[10px] font-semibold tracking-wider whitespace-nowrap transition-colors hover:border-primary sm:px-3.5 sm:py-1.5 sm:text-xs sm:tracking-widest"
            >
              GITHUB ↗
            </a>
            <a
              href={linkedinHref}
              target="_blank"
              rel="noreferrer"
              data-cursor="LINKEDIN ↗"
              className="rounded-full border border-border px-2.5 py-1 text-[10px] font-semibold tracking-wider whitespace-nowrap text-primary transition-colors hover:border-primary sm:px-3.5 sm:py-1.5 sm:text-xs sm:tracking-widest"
            >
              LINKEDIN ↗
            </a>
          </div>

          <div className="min-w-0 truncate text-end text-[10px] tracking-wider whitespace-nowrap sm:text-xs sm:tracking-widest">
            <span className="opacity-50">©</span>
            <span className="font-bold">
              {year}{" "}
              <span dir="ltr" className="bidi-ltr">
                {brandPart1} {brandPart2}
              </span>
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
