import { AlertCircle, Check, Loader2, Save } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";

export type SyncState = "synced" | "saving" | "dirty" | "invalid" | "error";

export function SyncStatusBadge({ state }: { state: SyncState }) {
  if (state === "saving") {
    return (
      <span
        role="status"
        aria-live="polite"
        className="inline-flex h-9 items-center gap-2 rounded-lg border border-primary/35 bg-primary/10 px-3 text-xs font-semibold text-primary"
      >
        <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
        Syncing…
      </span>
    );
  }
  if (state === "invalid") {
    return (
      <span
        role="status"
        aria-live="polite"
        className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-destructive/40 bg-destructive/10 px-3 text-xs font-semibold text-destructive"
      >
        <AlertCircle className="size-3.5" aria-hidden="true" />
        Check fields
      </span>
    );
  }
  if (state === "error") {
    return (
      <span
        role="status"
        aria-live="polite"
        className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-destructive/40 bg-destructive/10 px-3 text-xs font-semibold text-destructive"
      >
        <AlertCircle className="size-3.5" aria-hidden="true" />
        Sync failed
      </span>
    );
  }
  if (state === "dirty") {
    return (
      <span
        role="status"
        aria-live="polite"
        className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-primary/30 bg-card px-3 text-xs font-medium text-foreground"
      >
        <span className="size-2 rounded-full bg-primary animate-pulse" aria-hidden="true" />
        Auto-syncing…
      </span>
    );
  }
  return (
    <span
      role="status"
      aria-live="polite"
      className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-primary/25 bg-primary/5 px-3 text-xs font-semibold text-foreground"
    >
      <Check className="size-3.5 text-primary" aria-hidden="true" />
      Synced
    </span>
  );
}

export function SaveDirtyButton({
  dirty,
  saving,
  type = "button",
  label = "Save changes",
  savedLabel = "Synced",
  size = "lg",
  onClick,
}: {
  dirty: boolean;
  saving: boolean;
  type?: "button" | "submit";
  label?: string;
  savedLabel?: string;
  size?: "default" | "sm" | "lg";
  onClick?: () => void;
}) {
  if (!dirty && !saving) {
    return (
      <Button type="button" variant="outline" size={size} disabled>
        <Check className="size-4 text-primary" aria-hidden="true" />
        {savedLabel}
      </Button>
    );
  }
  return (
    <Button
      type={type}
      size={size}
      loading={saving}
      onClick={onClick}
    >
      {!saving ? <Save className="size-4" aria-hidden="true" /> : null}
      {saving ? "Saving…" : label}
    </Button>
  );
}

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div className="min-w-0">
        <h1 className="text-xl font-bold tracking-tight">{title}</h1>
        {description ? (
          <p className="mt-1 text-sm text-muted-foreground">{description}</p>
        ) : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}

export function Card({
  title,
  description,
  icon,
  children,
  className = "",
}: {
  title?: string;
  description?: string;
  icon?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`rounded-2xl border border-border bg-card p-5 sm:p-6 ${className}`}>
      {title ? (
        <div className="mb-4 flex items-start gap-2.5">
          {icon ? <span className="mt-0.5 text-primary">{icon}</span> : null}
          <div>
            <h2 className="text-base font-semibold">{title}</h2>
            {description ? (
              <p className="mt-0.5 text-xs text-muted-foreground">{description}</p>
            ) : null}
          </div>
        </div>
      ) : null}
      {children}
    </section>
  );
}

export function ErrorBanner({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div
      role="alert"
      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-destructive/35 bg-destructive/10 px-4 py-3 text-sm text-destructive"
    >
      <span>{message}</span>
      {onRetry ? (
        <button
          type="button"
          onClick={onRetry}
          className="cursor-pointer rounded-md border border-destructive/40 px-2.5 py-1 text-xs font-semibold hover:bg-destructive/10"
        >
          Retry
        </button>
      ) : null}
    </div>
  );
}
