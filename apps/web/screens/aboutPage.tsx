"use client";

import { ArrowRight, Download } from "lucide-react";
import Link from "next/link";
import { ARSENAL_CARDS } from "@/components/home/homeSections";
import { Reveal } from "@/components/motion/motionEffects";
import { useTransitionNav } from "@/components/motion/pageTransition";
import { PageHydrated } from "@/components/shared/pageHydrated";
import { RemoteImage } from "@/components/shared/remoteImage";
import { TiltCard } from "@/components/shared/tiltCard";
import { useLocaleNav } from "@/lib/useLocaleNav";
import { useI18n, usePortfolioStore } from "@/store/portfolioStore";

export function AboutPage() {
  const content = usePortfolioStore((s) => s.content);
  const resume = usePortfolioStore((s) => s.resume);
  const transitionNav = useTransitionNav();
  const { href } = useLocaleNav();
  const { t } = useI18n();

  const custom = content?.customText ?? {};
  const aboutAvatar = content?.aboutAvatar;
  const links = content?.links;

  const enGreeting = custom.aboutGreeting || "Hola.";
  const greeting = t("aboutGreeting", enGreeting);
  const fullName = custom.aboutName || "Abd Elrahman Essam Mohmed";
  const showPortrait = Boolean(aboutAvatar?.show && aboutAvatar?.url);

  const email = links?.email || "abdelrahmanessam99b@gmail.com";
  const phone = links?.phone || "+966 55 941 7201";
  const whatsapp = links?.whatsapp || "https://wa.me/966559417201";

  return (
    <main className="mx-auto max-w-7xl space-y-12 px-6 py-12 sm:px-12">
      <div
        className={`grid items-center gap-10 ${
          showPortrait ? "lg:grid-cols-[260px_1fr]" : "grid-cols-1"
        }`}
      >
        {showPortrait && aboutAvatar?.url ? (
          <div
            id="aboutAvatarWrap"
            data-enter
            className="about-portrait mx-auto w-full max-w-[260px]"
          >
            <div
              className={`aspect-square overflow-hidden border border-border bg-card shadow-2xl ${
                aboutAvatar.frame === "circle"
                  ? "rounded-full"
                  : aboutAvatar.frame === "arch"
                    ? "rounded-t-full rounded-b-3xl"
                    : "rounded-3xl"
              }`}
            >
              <RemoteImage
                src={aboutAvatar.url}
                alt={`Portrait of ${fullName}`}
                className="size-full object-cover"
                style={{ transform: `scale(${aboutAvatar.zoom || 1})` }}
              />
            </div>
          </div>
        ) : null}

        <div className="min-w-0 space-y-4">
          <h1
            data-enter
            className="display-extended text-5xl leading-[0.95] font-black sm:text-7xl md:text-8xl"
          >
            {greeting}
          </h1>
          <div data-enter className="text-xl font-bold sm:text-2xl">
            {fullName}
          </div>
          <div
            data-enter
            className="display-mono text-xs tracking-wider text-muted-foreground sm:text-sm"
          >
            {t(
              "aboutRole",
              "FRONT-END DEVELOPER · REACT / NEXT.JS / NUXT / VUE / TYPESCRIPT",
            )}
          </div>

          <div data-enter className="flex flex-wrap items-center gap-3 pt-2">
            {resume?.url ? (
              <a
                href={resume.url}
                target="_blank"
                rel="noreferrer"
                download={resume.originalName}
                className="magnetic-btn inline-flex items-center gap-2 rounded-full border border-border px-4 py-2 text-sm font-medium transition-colors hover:border-primary hover:bg-foreground/6"
              >
                <Download className="size-4 text-primary" aria-hidden="true" />
                <span>{t("footerResume", "Download résumé")}</span>
              </a>
            ) : null}
            <Link
              href={href("/contact")}
              onClick={(e) => {
                if (!e.metaKey && !e.ctrlKey) {
                  e.preventDefault();
                  transitionNav("/contact", t("navContact", "CONTACT"));
                }
              }}
              className="magnetic-btn inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-xs font-bold text-primary-foreground uppercase transition-all hover:brightness-110"
            >
              <span>{t("aboutOpenContact", "Open Contact Form")}</span>
              <ArrowRight className="icon-dir size-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>

      <Reveal className="space-y-4 border-t border-border pt-10">
        <div className="display-mono text-xs tracking-[0.22em] text-primary uppercase">
          {t("aboutStoryKicker", "STORY & APPROACH")}
        </div>
        <div className="max-w-3xl space-y-4 text-sm leading-relaxed text-foreground/90 sm:text-base">
          <p>
            {t(
              "aboutStory1",
              "I am a Front-End Developer specializing in scalable web applications and enterprise business platforms across e-commerce, healthcare, logistics, and internal administration.",
            )}
          </p>
          <p>
            {t(
              "aboutStory2",
              "I focus on clean feature-based frontend architecture, reusable shadcn/Tailwind v4 design systems, centralized design tokens, complex API integrations, OTP/2FA authentication, RBAC permission engines, and seamless bilingual Arabic/English RTL interfaces.",
            )}
          </p>
          <p>
            {t(
              "aboutStory3",
              "With a B.Sc. in Statistics and Mathematics from Tanta University (2020–2024), I combine mathematical rigor with generative motion craft (Framer Motion, GSAP, Three.js) to build products that feel alive and remain fast at scale.",
            )}
          </p>
        </div>
      </Reveal>

      <Reveal className="space-y-4 border-t border-border pt-10">
        <div className="display-mono text-xs tracking-[0.22em] text-primary uppercase">
          {t("aboutArsenal", "TECHNICAL ARSENAL")}
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {ARSENAL_CARDS.map((card, idx) => (
            <TiltCard
              key={card.kicker}
              className="space-y-1.5 rounded-xl border border-border bg-card p-5"
            >
              <div className="display-mono text-xs text-primary">
                {t(`arsenal${idx + 1}Kicker`, card.kicker)}
              </div>
              <div className="text-sm font-bold">
                {t(`arsenal${idx + 1}Title`, card.title)}
              </div>
              <div className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
                {t(`arsenal${idx + 1}Desc`, card.desc)}
              </div>
            </TiltCard>
          ))}
        </div>
      </Reveal>

      <Reveal className="space-y-4 border-t border-border pt-10">
        <div className="display-mono text-xs tracking-[0.22em] text-primary uppercase">
          {t("aboutDirect", "DIRECT CONTACT")}
        </div>
        <div className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
          <a
            href={whatsapp}
            target="_blank"
            rel="noreferrer"
            className="flex items-center justify-between rounded-xl border border-border bg-card px-4 py-3.5 transition-colors hover:border-primary"
          >
            <span className="text-muted-foreground">{t("phoneLabel", "Phone")}</span>
            <strong dir="ltr" className="bidi-ltr font-semibold text-primary">{phone}</strong>
          </a>
          <a
            href={`mailto:${email}`}
            className="flex items-center justify-between gap-2 rounded-xl border border-border bg-card px-4 py-3.5 transition-colors hover:border-primary"
          >
            <span className="text-muted-foreground">{t("emailLabel", "Email")}</span>
            <strong dir="ltr" className="bidi-ltr truncate font-semibold">{email}</strong>
          </a>
        </div>
      </Reveal>
      <PageHydrated />
    </main>
  );
}
