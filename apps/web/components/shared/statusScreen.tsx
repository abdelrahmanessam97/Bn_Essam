"use client";

import { AlertTriangle, ArrowLeft, Compass, RefreshCw } from "lucide-react";
import Link from "next/link";
import { BrandLogo } from "@/components/shared/brandLogo";
import { Button } from "@/components/ui/button";
import { useLocaleNav } from "@/lib/useLocaleNav";
import { useI18n } from "@/store/portfolioStore";

export function StatusScreen({
  code,
  title,
  description,
  onRetry,
}: {
  code: "404" | "500";
  title: string;
  description: string;
  onRetry?: () => void;
}) {
  const { t } = useI18n();
  const { href } = useLocaleNav();

  return (
    <main className="studio-grid-bg relative flex min-h-screen flex-col items-center justify-center px-4 py-16 text-center">
      <div className="mx-auto flex w-full max-w-lg flex-col items-center gap-5 rounded-3xl border border-border bg-card/90 p-8 shadow-[0_24px_80px_rgba(0,0,0,0.55)] backdrop-blur-md">
        <BrandLogo size="lg" />
        <span className="inline-flex items-center gap-2 rounded-full border border-primary/35 bg-primary/10 px-3.5 py-1 font-mono text-xs font-bold uppercase tracking-widest text-primary">
          {code === "404" ? (
            <Compass className="size-3.5" aria-hidden="true" />
          ) : (
            <AlertTriangle className="size-3.5" aria-hidden="true" />
          )}
          {t("statusPrefix", "STATUS")} // {code}
        </span>
        <h1 className="font-display text-2xl font-extrabold tracking-tight sm:text-3xl">
          {title}
        </h1>
        <p className="max-w-md text-sm leading-relaxed text-muted-foreground">
          {description}
        </p>
        <div className="mt-2 flex flex-wrap items-center justify-center gap-3">
          {onRetry ? (
            <Button type="button" size="lg" onClick={onRetry}>
              <RefreshCw className="size-4" aria-hidden="true" />
              {t("tryAgain", "Try again")}
            </Button>
          ) : null}
          <Button asChild variant={onRetry ? "outline" : "default"} size="lg">
            <Link href={href("/")}>
              <ArrowLeft className="icon-dir size-4" aria-hidden="true" />
              {t("backToPortfolio", "Back to portfolio")}
            </Link>
          </Button>
        </div>
      </div>
    </main>
  );
}
