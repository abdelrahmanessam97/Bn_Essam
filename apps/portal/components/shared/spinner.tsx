import { cn } from "cn";
import { Loader2 } from "lucide-react";
import { BrandLogo } from "@/components/shared/brandLogo";
import { StudioPageSkeleton } from "@/components/shared/studioSkeletons";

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
      className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background px-4 text-foreground"
      style={{
        backgroundImage:
          "radial-gradient(circle at 20% 15%, color-mix(in srgb, var(--primary) 15%, transparent), transparent 38%)",
      }}
    >
      <div className="relative flex size-14 items-center justify-center">
        <BrandLogo size="lg" />
        <span
          className="pointer-events-none absolute -inset-1.5 rounded-[18px] border border-primary/25 border-t-primary animate-spin"
          aria-hidden="true"
        />
      </div>
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Loader2
          className="size-4 animate-spin text-primary"
          aria-hidden="true"
        />
        <span>{label}</span>
      </div>
    </main>
  );
}

export function SectionLoader() {
  return <StudioPageSkeleton />;
}
