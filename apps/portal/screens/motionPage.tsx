"use client";

import { ArrowDown, ArrowUp, Eye, EyeOff } from "lucide-react";
import { useMemo, useState } from "react";
import { FieldMessage } from "@/components/shared/fieldMessage";
import {
  Card,
  ErrorBanner,
  PageHeader,
  SaveDirtyButton,
} from "@/components/shared/pageHeader";
import type { SettingSpec } from "@/components/shared/settingsFields";
import {
  ThemeGroupCard,
  ThemeGroupSkeletonCard,
} from "@/components/shared/themeGroupCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { apiRequest } from "@/lib/api";
import { notifyError, notifySuccess } from "@/lib/toast";
import { useRemote } from "@/lib/useRemote";
import type { SiteContent, ThemeSettings } from "@/types/api";

const MOTION_SPECS: SettingSpec[] = [
  { key: "textFx", label: "Text animation", type: "select", options: ["SplitText", "DecryptedText", "BlurWords", "Shiny", "Glitch", "SkewWave"] },
  { key: "pageTransition", label: "Page transition", type: "select", options: ["Curtain Wipe", "Iris", "Flip 3D", "Pixel Dissolve", "None"] },
  { key: "projectLayout", label: "Projects layout", type: "select", options: ["editorial", "grid", "bento"] },
  { key: "pageEnter", label: "Page open effect", type: "select", options: ["depth", "mask", "zoom", "slide", "fade"] },
  { key: "brandTextStyle", label: "Brand text style", type: "select", options: ["shimmer", "3d", "outline", "plain"] },
  { key: "srDur", label: "Reveal duration (ms)", type: "number", min: 0, max: 5000, step: 10 },
  { key: "srStagger", label: "Reveal stagger (ms)", type: "number", min: 0, max: 1000, step: 5 },
  { key: "photoTilt", label: "3D photo tilt (deg)", type: "number", min: 0, max: 45 },
  { key: "preloaderSpeed", label: "Preloader speed", type: "number", min: 0.2, max: 5, step: 0.1 },
  { key: "srReplay", label: "Replay reveals on scroll", type: "switch" },
  { key: "wordHighlight", label: "Word highlight", type: "switch" },
  { key: "countUp", label: "Count-up numbers", type: "switch" },
  { key: "preloaderOn", label: "Loading screen", type: "switch" },
];

export function MotionPage() {
  const theme = useRemote<{ success: true; data: ThemeSettings }>("/theme");
  const content = useRemote<{ success: true; data: SiteContent }>("/content");

  const failure = theme.error ?? content.error;
  if (failure && !theme.loading && !content.loading && (!theme.data || !content.data)) {
    return (
      <section className="grid min-w-0 gap-5">
        <PageHeader
          title="Animations & Layout"
          description="Save motion and layout changes when you are ready. Section order still updates as you move items."
        />
        <ErrorBanner
          message={failure}
          onRetry={() => {
            theme.reload();
            content.reload();
          }}
        />
      </section>
    );
  }

  return (
    <section className="grid min-w-0 gap-5">
      <PageHeader
        title="Animations & Layout"
        description="Save motion and layout changes when you are ready. Section order still updates as you move items."
      />
      {theme.loading && !theme.data ? (
        <ThemeGroupSkeletonCard
          title="Animations"
          description="Text, page, and reveal motion."
          specs={MOTION_SPECS}
        />
      ) : theme.data ? (
        <ThemeGroupCard
          group="motion"
          title="Animations"
          description="Text, page, and reveal motion."
          specs={MOTION_SPECS}
          initial={theme.data.data.motion}
        />
      ) : null}

      {content.loading && !content.data ? (
        <Card title="Layout" description="Global spacing and section order.">
          <div className="flex flex-col gap-1.5 sm:w-56">
            <span className="text-sm font-medium">Section spacing (px)</span>
            <Skeleton className="h-9 w-full rounded-lg" />
          </div>
          <div className="mt-5 flex flex-col gap-2">
            {Array.from({ length: 8 }).map((_, index) => (
              <Skeleton key={index} className="h-11 w-full rounded-xl" />
            ))}
          </div>
        </Card>
      ) : content.data ? (
        <LayoutCard
          key={`layout-${content.data.data.updatedAt}`}
          content={content.data.data}
          onSaved={content.reload}
        />
      ) : null}
    </section>
  );
}

function LayoutCard({
  content,
  onSaved,
}: {
  content: SiteContent;
  onSaved: () => void;
}) {
  const [spacing, setSpacing] = useState(String(content.spacing));
  const [spacingError, setSpacingError] = useState("");
  const [saving, setSaving] = useState(false);
  const [pendingAction, setPendingAction] = useState<{
    id: string;
    kind: "up" | "down";
  } | null>(null);
  const [visibility, setVisibility] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(content.sections.map((section) => [section.id, section.visible])),
  );
  const sections = [...content.sections].sort((a, b) => a.order - b.order);

  const dirty = useMemo(() => {
    if (spacing !== String(content.spacing)) return true;
    return content.sections.some(
      (section) => (visibility[section.id] ?? section.visible) !== section.visible,
    );
  }, [content.sections, content.spacing, spacing, visibility]);

  function onSpacingChange(raw: string) {
    setSpacing(raw);
    const value = Number(raw);
    if (raw.trim() === "" || Number.isNaN(value) || value < 0 || value > 240) {
      setSpacingError("Spacing must be a number from 0 to 240.");
      return;
    }
    setSpacingError("");
  }

  function toggleVisibility(id: string) {
    setVisibility((current) => ({
      ...current,
      [id]: !(current[id] ?? true),
    }));
  }

  async function saveLayout() {
    if (!dirty || saving) return;
    const value = Number(spacing);
    if (spacing.trim() === "" || Number.isNaN(value) || value < 0 || value > 240) {
      setSpacingError("Spacing must be a number from 0 to 240.");
      notifyError("Check the highlighted fields");
      return;
    }

    setSaving(true);
    try {
      if (value !== content.spacing) {
        await apiRequest("/content", {
          method: "PATCH",
          body: { spacing: value },
        });
      }
      for (const section of content.sections) {
        const nextVisible = visibility[section.id] ?? section.visible;
        if (nextVisible !== section.visible) {
          await apiRequest(`/content/sections/${section.id}`, {
            method: "PATCH",
            body: { visible: nextVisible },
          });
        }
      }
      notifySuccess("Layout saved", "Spacing and section visibility are live.");
      onSaved();
    } catch (reason) {
      notifyError(
        "Could not save layout",
        reason instanceof Error ? reason.message : undefined,
      );
    } finally {
      setSaving(false);
    }
  }

  async function move(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= sections.length) return;
    const ids = sections.map((section) => section.id);
    [ids[index], ids[target]] = [ids[target], ids[index]];
    setPendingAction({
      id: sections[index].id,
      kind: direction < 0 ? "up" : "down",
    });
    try {
      await apiRequest("/content/sections/reorder", {
        method: "PUT",
        body: { sectionIds: ids },
      });
      notifySuccess("Section order saved", sections[index].label);
      onSaved();
    } catch (reason) {
      notifyError(
        "Could not reorder",
        reason instanceof Error ? reason.message : undefined,
      );
    } finally {
      setPendingAction(null);
    }
  }

  return (
    <Card title="Layout" description="Global spacing and section order.">
      <div className="grid min-w-0 items-end gap-3 sm:grid-cols-[minmax(0,1fr)_auto]">
        <div className="flex min-w-[12rem] flex-col gap-1.5">
          <Label htmlFor="spacing">Section spacing (px)</Label>
          <Input
            id="spacing"
            type="number"
            min={0}
            max={240}
            aria-invalid={Boolean(spacingError)}
            value={spacing}
            onChange={(event) => onSpacingChange(event.target.value)}
          />
        </div>
        <SaveDirtyButton
          dirty={dirty}
          saving={saving}
          onClick={() => void saveLayout()}
        />
      </div>
      <FieldMessage message={spacingError} />

      <ol className="mt-5 flex flex-col gap-2">
        {sections.map((section, index) => (
          <li
            key={section.id}
            className={`flex items-center justify-between gap-3 rounded-xl border border-border bg-background/60 px-3 py-2.5 ${
              (visibility[section.id] ?? section.visible) ? "" : "opacity-60"
            }`}
          >
            <span className="flex min-w-0 items-center gap-3">
              <span className="font-mono text-xs text-primary">
                {String(index + 1).padStart(2, "0")}
              </span>
              <span className="truncate text-sm font-medium">
                {section.label}
              </span>
            </span>
            <span className="flex shrink-0 items-center gap-1">
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label={`Move ${section.label} up`}
                loading={
                  pendingAction?.id === section.id &&
                  pendingAction.kind === "up"
                }
                disabled={index === 0 || pendingAction !== null}
                onClick={() => void move(index, -1)}
              >
                {!(
                  pendingAction?.id === section.id &&
                  pendingAction.kind === "up"
                ) ? (
                  <ArrowUp className="size-3.5" aria-hidden="true" />
                ) : null}
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label={`Move ${section.label} down`}
                loading={
                  pendingAction?.id === section.id &&
                  pendingAction.kind === "down"
                }
                disabled={index === sections.length - 1 || pendingAction !== null}
                onClick={() => void move(index, 1)}
              >
                {!(
                  pendingAction?.id === section.id &&
                  pendingAction.kind === "down"
                ) ? (
                  <ArrowDown className="size-3.5" aria-hidden="true" />
                ) : null}
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label={
                  (visibility[section.id] ?? section.visible)
                    ? `Hide ${section.label}`
                    : `Show ${section.label}`
                }
                disabled={pendingAction !== null || saving}
                onClick={() => toggleVisibility(section.id)}
              >
                {(visibility[section.id] ?? section.visible) ? (
                  <Eye className="size-3.5" aria-hidden="true" />
                ) : (
                  <EyeOff className="size-3.5" aria-hidden="true" />
                )}
              </Button>
            </span>
          </li>
        ))}
      </ol>
    </Card>
  );
}
