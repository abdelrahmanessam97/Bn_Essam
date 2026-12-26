"use client";

import { Check, Loader2, Trash2, X } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";

export function ConfirmButton({
  label = "Delete",
  confirmLabel = "Confirm",
  ariaLabel,
  loading = false,
  disabled = false,
  size = "sm",
  onConfirm,
}: {
  label?: string;
  confirmLabel?: string;
  ariaLabel?: string;
  loading?: boolean;
  disabled?: boolean;
  size?: "xs" | "sm" | "default";
  onConfirm: () => void | Promise<void>;
}) {
  const [armed, setArmed] = useState(false);

  if (loading) {
    return (
      <Button type="button" variant="destructive" size={size} disabled>
        <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
        Deleting…
      </Button>
    );
  }

  if (!armed) {
    return (
      <Button
        type="button"
        variant="ghost"
        size={size}
        disabled={disabled}
        aria-label={ariaLabel ?? label}
        className="text-muted-foreground hover:text-destructive"
        onClick={() => setArmed(true)}
      >
        <Trash2 className="size-3.5" aria-hidden="true" />
        {label}
      </Button>
    );
  }

  return (
    <span
      className="inline-flex items-center gap-1.5"
      role="group"
      aria-label="Confirm deletion"
    >
      <Button
        type="button"
        variant="destructive"
        size={size}
        disabled={disabled}
        onClick={async () => {
          await onConfirm();
          setArmed(false);
        }}
      >
        <Check className="size-3.5" aria-hidden="true" />
        {confirmLabel}
      </Button>
      <Button
        type="button"
        variant="outline"
        size={size}
        disabled={disabled}
        onClick={() => setArmed(false)}
      >
        <X className="size-3.5" aria-hidden="true" />
        Cancel
      </Button>
    </span>
  );
}
