"use client";

import { ArrowUpRight } from "lucide-react";
import { ContactForm } from "@/components/contact/contactForm";
import { PageHydrated } from "@/components/shared/pageHydrated";
import { TiltCard } from "@/components/shared/tiltCard";
import { useI18n, usePortfolioStore } from "@/store/portfolioStore";

export function ContactPage() {
  const content = usePortfolioStore((s) => s.content);
  const { t } = useI18n();

  const custom = content?.customText ?? {};
  const links = content?.links;
  const enHeading = custom.contactTitle || "LET'S BUILD SOMETHING BOLD.";
  const heading = t("contactTitle", enHeading);

  const email = links?.email || "abdelrahmanessam99b@gmail.com";
  const phone = links?.phone || "+966 55 941 7201";
  const whatsapp = links?.whatsapp || "https://wa.me/966559417201";
  const location =
    links?.location || "Al-Falah District, Riyadh, KSA · Cairo, EG";

  return (
    <main className="mx-auto max-w-7xl px-6 py-12 sm:px-12 sm:py-16">
      <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12">
        <div data-enter className="min-w-0 space-y-6 lg:col-span-5">
          <div className="space-y-3">
            <div className="display-mono inline-flex items-center gap-2 text-xs tracking-[0.2em] text-primary uppercase">
              <span className="pulse-dot size-2 rounded-full bg-primary" />
              <span>{t("getInTouch", "GET IN TOUCH")}</span>
            </div>
            <h1 className="display-extended text-3xl leading-[0.98] font-black break-words uppercase sm:text-5xl">
              {heading}
            </h1>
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
          <ContactForm idPrefix="page-contact" />
        </div>
      </div>
      <PageHydrated />
    </main>
  );
}
