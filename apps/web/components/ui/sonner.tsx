"use client";

import { AlertCircle, CheckCircle2, Info, Loader2, TriangleAlert } from "lucide-react";
import { Toaster as Sonner } from "sonner";
import { useI18n } from "@/store/portfolioStore";

export function Toaster() {
  const { t, direction } = useI18n();

  return (
    <Sonner
      dir={direction}
      position="top-center"
      offset={{ top: 80 }}
      mobileOffset={{ top: 76, right: 12, left: 12 }}
      visibleToasts={4}
      duration={4200}
      closeButton
      icons={{
        success: (
          <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-400 ring-1 ring-emerald-500/35">
            <CheckCircle2 className="size-4" aria-hidden="true" />
          </span>
        ),
        error: (
          <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-destructive/15 text-destructive ring-1 ring-destructive/40">
            <AlertCircle className="size-4" aria-hidden="true" />
          </span>
        ),
        warning: (
          <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-amber-500/15 text-amber-400 ring-1 ring-amber-500/35">
            <TriangleAlert className="size-4" aria-hidden="true" />
          </span>
        ),
        info: (
          <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary ring-1 ring-primary/35">
            <Info className="size-4" aria-hidden="true" />
          </span>
        ),
        loading: (
          <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary ring-1 ring-primary/35">
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          </span>
        ),
      }}
      toastOptions={{
        unstyled: true,
        closeButtonAriaLabel: t("toastClose", "Close notification"),
        classNames: {
          toast:
            "studio-toast group pointer-events-auto relative flex w-full max-w-[360px] items-center gap-3 overflow-hidden rounded-2xl border border-border bg-card/95 px-4 py-3.5 text-foreground shadow-[0_20px_50px_-12px_rgba(0,0,0,0.85)] backdrop-blur-xl",
          title: "text-[13px] leading-snug font-bold tracking-tight text-foreground",
          description: "mt-0.5 text-xs leading-relaxed text-muted-foreground",
          content: "min-w-0 flex-1",
          closeButton:
            "!static !ms-auto !order-last !transform-none flex size-6 shrink-0 items-center justify-center rounded-full border border-border/80 bg-foreground/5 text-muted-foreground transition-colors hover:border-primary/60 hover:bg-foreground/10 hover:text-foreground",
        },
      }}
    />
  );
}
