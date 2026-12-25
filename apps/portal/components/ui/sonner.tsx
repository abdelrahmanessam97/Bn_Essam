"use client";

import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Info,
  Loader2,
} from "lucide-react";
import { Toaster as Sonner, type ToasterProps } from "sonner";

export function Toaster(props: ToasterProps) {
  return (
    <Sonner
      theme="dark"
      position="bottom-right"
      richColors
      closeButton
      className="toaster group"
      icons={{
        success: <CheckCircle2 className="size-4 text-emerald-400" />,
        error: <AlertCircle className="size-4 text-red-400" />,
        warning: <AlertTriangle className="size-4 text-amber-400" />,
        info: <Info className="size-4 text-sky-400" />,
        loading: <Loader2 className="size-4 animate-spin text-primary" />,
      }}
      toastOptions={{
        classNames: {
          toast:
            "group toast rounded-xl border border-border bg-card text-foreground shadow-[0_18px_45px_rgba(0,0,0,0.55)]",
          title: "text-sm font-semibold text-foreground",
          description: "text-xs text-muted-foreground",
          actionButton:
            "cursor-pointer rounded-md bg-primary px-2.5 py-1 text-xs font-semibold text-primary-foreground",
          cancelButton:
            "cursor-pointer rounded-md bg-muted px-2.5 py-1 text-xs text-muted-foreground",
          closeButton:
            "cursor-pointer border-border bg-card text-muted-foreground hover:text-foreground ",
        },
      }}
      {...props}
    />
  );
}
