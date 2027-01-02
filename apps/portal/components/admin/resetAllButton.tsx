"use client";

import { RotateCcw } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { apiRequest, clearApiCache } from "@/lib/useApi";
import { notifyError, notifySuccess } from "@/lib/toast";
import { useThemeStore } from "@/store/themeStore";
import type { ThemeSettings } from "@/types/api";

export function ResetAllButton({ onReset }: { onReset: () => void }) {
  const setStudioTheme = useThemeStore((state) => state.setTheme);
  const setStudioLogoUrl = useThemeStore((state) => state.setLogoUrl);
  const [open, setOpen] = useState(false);
  const [resetting, setResetting] = useState(false);

  async function resetAll() {
    setResetting(true);
    try {
      const theme = await apiRequest<{
        success: true;
        data: ThemeSettings;
      }>("/theme/presets/noir", { method: "POST" });
      await apiRequest("/content", {
        method: "PATCH",
        body: { spacing: 64 },
      });
      setStudioTheme(theme.data.colors, theme.data.activePreset);
      setStudioLogoUrl(null);
      clearApiCache();
      onReset();
      setOpen(false);
      notifySuccess("Reset all settings to defaults");
    } catch (reason) {
      notifyError(
        "Could not reset settings",
        reason instanceof Error ? reason.message : undefined,
      );
    } finally {
      setResetting(false);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!resetting) setOpen(next);
      }}
    >
      <DialogTrigger asChild>
        <button
          type="button"
          className="inline-flex h-10 min-w-10 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-border bg-background px-0 text-xs font-medium text-foreground transition-colors duration-200 hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-60 sm:h-9 sm:min-w-0 sm:px-3"
          aria-label="Reset All"
          disabled={resetting}
        >
          <RotateCcw className="size-3.5" aria-hidden="true" />
          <span className="hidden sm:inline">Reset All</span>
        </button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md" showCloseButton={!resetting}>
        <DialogHeader>
          <DialogTitle>Reset all settings?</DialogTitle>
          <DialogDescription>
            This restores the studio defaults: Noir theme, 64px section
            spacing, and the default logo. Your section copy and projects stay
            as they are.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose asChild>
            <Button type="button" variant="outline" disabled={resetting}>
              Cancel
            </Button>
          </DialogClose>
          <Button
            type="button"
            loading={resetting}
            disabled={resetting}
            onClick={() => void resetAll()}
          >
            <RotateCcw data-icon="inline-start" />
            Reset defaults
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
