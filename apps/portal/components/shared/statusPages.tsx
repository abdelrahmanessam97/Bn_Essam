import {
  AlertTriangle,
  ArrowLeft,
  Compass,
  Home,
  RefreshCw,
} from "lucide-react";
import Link from "next/link";
import { BrandLogo } from "@/components/shared/brandLogo";
import { Button } from "@/components/ui/button";

interface StatusAction {
  label: string;
  onClick?: () => void;
  href?: string;
}

export function StatusPage({
  code = "404",
  variant = "not-found",
  title,
  description,
  action,
  secondaryAction,
}: {
  code?: string;
  variant?: "not-found" | "error";
  title: string;
  description: string;
  action?: StatusAction;
  secondaryAction?: StatusAction;
}) {
  const isError = variant === "error";
  const Icon = isError ? AlertTriangle : Compass;

  return (
    <main
      className="flex min-h-screen items-center justify-center bg-background px-4 py-10 text-foreground"
      style={{
        backgroundImage:
          "radial-gradient(circle at 22% 16%, color-mix(in srgb, var(--primary) 18%, transparent), transparent 36%), radial-gradient(circle at 82% 84%, color-mix(in srgb, var(--primary) 9%, transparent), transparent 40%)",
      }}
    >
      <div className="relative w-full max-w-lg overflow-hidden rounded-[22px] border border-border bg-card px-6 py-8 shadow-[0_28px_70px_rgba(0,0,0,0.35)] sm:px-8">
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary/70 to-transparent"
          aria-hidden="true"
        />
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <BrandLogo size="sm" />
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Admin Studio
            </span>
          </div>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold tracking-wider ${
              isError
                ? "border-destructive/40 bg-destructive/10 text-destructive"
                : "border-primary/35 bg-primary/10 text-primary"
            }`}
          >
            <Icon className="size-3.5" aria-hidden="true" />
            {code}
          </span>
        </div>

        <p
          className="mt-6 font-mono text-6xl font-black tracking-tighter text-foreground/95 sm:text-7xl"
          aria-hidden="true"
        >
          {code}
        </p>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-foreground">
          {title}
        </h1>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">
          {description}
        </p>

        <div className="mt-7 flex flex-col gap-2.5 sm:flex-row">
          {action?.href ? (
            <Button asChild size="lg" className="w-full sm:w-auto">
              <Link href={action.href}>
                <Home className="size-4" aria-hidden="true" />
                {action.label}
              </Link>
            </Button>
          ) : null}
          {action?.onClick ? (
            <Button
              size="lg"
              className="w-full sm:w-auto"
              onClick={action.onClick}
            >
              <RefreshCw className="size-4" aria-hidden="true" />
              {action.label}
            </Button>
          ) : null}
          {secondaryAction?.href ? (
            <Button
              asChild
              variant="outline"
              size="lg"
              className="w-full sm:w-auto"
            >
              <Link href={secondaryAction.href}>
                <ArrowLeft className="size-4" aria-hidden="true" />
                {secondaryAction.label}
              </Link>
            </Button>
          ) : null}
        </div>
      </div>
    </main>
  );
}
