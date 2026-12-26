import { cn } from "cn";
import { Loader2 } from "lucide-react";
import { AeLogo } from "@/components/shared/aeLogo";

export function Spinner({
  className,
  label,
}: {
  className?: string;
  label?: string;
}) {
  return (
    <span
      role="status"
      aria-live="polite"
      className="inline-flex items-center gap-2"
    >
      <Loader2
        className={cn("size-4 animate-spin text-primary", className)}
        aria-hidden="true"
      />
      {label ? (
        <span className="text-sm text-muted-foreground">{label}</span>
      ) : (
        <span className="sr-only">Loading</span>
      )}
    </span>
  );
}

export function FullPageLoader({
  label = "Loading Admin Studio…",
}: {
  label?: string;
}) {
  return (
    <main
      role="status"
      aria-live="polite"
      aria-busy="true"
      className="flex min-h-screen flex-col items-center justify-center gap-4 px-4"
      style={{
        background:
          "radial-gradient(circle at 20% 15%, rgba(254,102,1,0.12), transparent 36%), #09090b",
      }}
    >
      <div className="relative flex size-14 items-center justify-center">
        <AeLogo className="size-14" />
        <span
          className="absolute -inset-1.5 rounded-[18px] border border-primary/25 border-t-primary animate-spin"
          aria-hidden="true"
        />
      </div>
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Loader2 className="size-4 animate-spin text-primary" aria-hidden="true" />
        <span>{label}</span>
      </div>
    </main>
  );
}

export function SectionLoader({
  label = "Loading workspace…",
}: {
  label?: string;
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className="flex min-h-[45vh] flex-col items-center justify-center gap-3 rounded-2xl border border-border/70 bg-card/50 p-8"
    >
      <Loader2 className="size-7 animate-spin text-primary" aria-hidden="true" />
      <p className="text-sm font-medium text-muted-foreground">{label}</p>
    </div>
  );
}
