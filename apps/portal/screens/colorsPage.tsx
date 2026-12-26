"use client";

import {
  Check,
  Copy,
  Eye,
  Loader2,
  Palette,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { BrandLogo } from "@/components/shared/brandLogo";
import { FieldMessage } from "@/components/shared/fieldMessage";
import {
  Card,
  ErrorBanner,
  PageHeader,
  SyncStatusBadge,
  type SyncState,
} from "@/components/shared/pageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { apiRequest, applyFieldErrors } from "@/lib/api";
import { themeColorsSchema } from "@/lib/schemas";
import { contrastForeground, parseRgb } from "@/lib/themeDom";
import { notifyError, notifySuccess } from "@/lib/toast";
import { useRemote } from "@/lib/useRemote";
import { useThemeStore } from "@/store/themeStore";
import type { ThemeColors, ThemeSettings } from "@/types/api";

const COLOR_FIELDS: {
  key: keyof ThemeColors;
  label: string;
  hint: string;
}[] = [
  { key: "bg", label: "Background", hint: "Main page & studio canvas" },
  { key: "surface", label: "Card surface", hint: "Elevated panels & cards" },
  { key: "ink", label: "Primary text", hint: "Headings & body copy" },
  { key: "muted", label: "Muted text", hint: "Captions & secondary labels" },
  { key: "border", label: "Border", hint: "Hairline dividers (hex or rgba)" },
  { key: "accent", label: "Brand accent", hint: "Buttons, active nav & AE logo" },
];

const HEX6 = /^#[0-9a-fA-F]{6}$/;

function toPickerHex(value: string): string {
  if (HEX6.test(value.trim())) return value.trim();
  const { r, g, b } = parseRgb(value);
  const hex = (n: number) => n.toString(16).padStart(2, "0");
  return `#${hex(r)}${hex(g)}${hex(b)}`;
}

export function ColorsPage() {
  const { data, loading, error, reload } = useRemote<{
    success: true;
    data: ThemeSettings;
  }>("/theme");

  if (loading && !data) {
    return (
      <section role="status" aria-busy="true" className="grid min-w-0 gap-5">
        <span className="sr-only">Loading colors…</span>
        <PageHeader
          title="Colors & Studio Theme"
          description="1-click presets and fine-grained tokens sync automatically to your Portfolio Website, Admin Studio, and AE Brand Logo."
          actions={<Skeleton className="h-9 w-24 rounded-lg" />}
        />
        <Card
          title="1-Click Theme Presets"
          description="Select a curated studio palette to apply immediately."
          icon={<Palette className="size-4" aria-hidden="true" />}
        >
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <div
                key={index}
                className="flex flex-col justify-between gap-3 rounded-xl border border-border bg-background/60 p-3.5"
              >
                <div className="flex items-center gap-2.5">
                  <Skeleton className="size-9 rounded-lg" />
                  <div className="space-y-1.5">
                    <Skeleton className="h-3.5 w-24" />
                    <Skeleton className="h-3 w-20" />
                  </div>
                </div>
                <div className="flex items-center justify-between border-t border-border/70 pt-2.5">
                  <div className="flex gap-1.5">
                    <Skeleton className="size-3.5 rounded-full" />
                    <Skeleton className="size-3.5 rounded-full" />
                    <Skeleton className="size-3.5 rounded-full" />
                    <Skeleton className="size-3.5 rounded-full" />
                  </div>
                  <Skeleton className="h-3 w-12" />
                </div>
              </div>
            ))}
          </div>
        </Card>

        <div className="grid min-w-0 gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(18rem,22rem)]">
          <Card
            title="Fine-Grained Color Tokens"
            description="Adjust any token below — changes auto-save and update your Studio UI live."
            icon={<Sparkles className="size-4" aria-hidden="true" />}
          >
            <div className="grid gap-4 sm:grid-cols-2">
              {COLOR_FIELDS.map((field) => (
                <div
                  key={field.key}
                  className="flex flex-col gap-2 rounded-xl border border-border bg-background/55 p-3"
                >
                  <div className="space-y-1">
                    <p className="text-xs font-semibold">{field.label}</p>
                    <p className="text-[11px] text-muted-foreground">
                      {field.hint}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Skeleton className="size-9 shrink-0 rounded-lg" />
                    <Skeleton className="h-9 flex-1 rounded-lg" />
                  </div>
                </div>
              ))}
            </div>
          </Card>

          <Card
            title="Live Synced Mini-Stage"
            description="Real-time preview of your portfolio & brand emblem."
            icon={<Eye className="size-4" aria-hidden="true" />}
          >
            <Skeleton className="h-64 w-full rounded-2xl" />
          </Card>
        </div>
      </section>
    );
  }

  if (error && !data) return <ErrorBanner message={error} onRetry={reload} />;
  if (!data) return null;

  return <ColorsBody theme={data.data} onSaved={reload} />;
}

function ColorsBody({
  theme,
  onSaved,
}: {
  theme: ThemeSettings;
  onSaved: () => void;
}) {
  const setStudioTheme = useThemeStore((state) => state.setTheme);
  const [savedColors, setSavedColors] = useState<ThemeColors>(theme.colors);
  const [colors, setColors] = useState<ThemeColors>(theme.colors);
  const [activePreset, setActivePreset] = useState(theme.activePreset);
  const [errors, setErrors] = useState<
    Partial<Record<keyof ThemeColors, string>>
  >({});
  const [syncState, setSyncState] = useState<SyncState>("synced");
  const [applying, setApplying] = useState<string | null>(null);
  const debounceRef = useRef<number | null>(null);

  useEffect(() => {
    setStudioTheme(theme.colors, theme.activePreset);
  }, [theme.colors, theme.activePreset, setStudioTheme]);

  useEffect(() => {
    return () => {
      if (debounceRef.current) window.clearTimeout(debounceRef.current);
    };
  }, []);

  async function persistColors(nextColors: ThemeColors, nextPreset: string) {
    setSyncState("saving");
    try {
      await apiRequest("/theme", {
        method: "PATCH",
        body: { activePreset: nextPreset, colors: nextColors },
      });
      setSavedColors(nextColors);
      setSyncState("synced");
      notifySuccess("Colors synced", "Studio & website palette updated.");
    } catch (reason) {
      setSyncState("error");
      const message = applyFieldErrors(reason, (field, issue) => {
        const key = field.split(".").pop() as keyof ThemeColors;
        setErrors((current) => ({ ...current, [key]: issue.message }));
      });
      notifyError("Could not sync colors", message ?? undefined);
    }
  }

  function update(key: keyof ThemeColors, value: string) {
    const next = { ...colors, [key]: value };
    setColors(next);
    setActivePreset("custom");

    if (debounceRef.current) window.clearTimeout(debounceRef.current);

    const parsed = themeColorsSchema.safeParse(next);
    if (!parsed.success) {
      const nextErrors: Partial<Record<keyof ThemeColors, string>> = {};
      for (const issue of parsed.error.issues) {
        nextErrors[issue.path[0] as keyof ThemeColors] = issue.message;
      }
      setErrors(nextErrors);
      setSyncState("error");
      return;
    }

    setErrors({});
    setStudioTheme(parsed.data, "custom");
    setSyncState("dirty");
    debounceRef.current = window.setTimeout(() => {
      void persistColors(parsed.data, "custom");
    }, 600);
  }

  async function applyPreset(
    id: string,
    label: string,
    presetColors: ThemeColors,
  ) {
    if (debounceRef.current) window.clearTimeout(debounceRef.current);
    setApplying(id);
    setSyncState("saving");
    setErrors({});
    setColors(presetColors);
    setActivePreset(id);
    setStudioTheme(presetColors, id);
    try {
      await apiRequest(`/theme/presets/${id}`, { method: "POST" });
      setSavedColors(presetColors);
      setSyncState("synced");
      notifySuccess(
        "Preset applied",
        `${label} is now active across Studio & Web.`,
      );
      onSaved();
    } catch (reason) {
      setColors(savedColors);
      setStudioTheme(savedColors);
      setSyncState("error");
      notifyError(
        "Could not apply preset",
        reason instanceof Error ? reason.message : undefined,
      );
    } finally {
      setApplying(null);
    }
  }

  function revertInvalid() {
    if (debounceRef.current) window.clearTimeout(debounceRef.current);
    setColors(savedColors);
    setErrors({});
    setSyncState("synced");
    setStudioTheme(savedColors);
  }

  async function copyColor(label: string, value: string) {
    try {
      await navigator.clipboard.writeText(value);
      notifySuccess("Copied", `${label}: ${value}`);
    } catch {
      notifyError("Could not copy color");
    }
  }

  const onAccent = contrastForeground(colors.accent);
  const hasErrors = Object.values(errors).some(Boolean);

  return (
    <section className="grid min-w-0 gap-5">
      <PageHeader
        title="Colors & Studio Theme"
        description="1-click presets and fine-grained tokens sync automatically to your Portfolio Website, Admin Studio, and AE Brand Logo."
        actions={
          <>
            {hasErrors ? (
              <Button
                type="button"
                variant="outline"
                onClick={revertInvalid}
              >
                <RotateCcw className="size-3.5" aria-hidden="true" />
                Revert
              </Button>
            ) : null}
            <SyncStatusBadge state={syncState} />
          </>
        }
      />

      <Card
        title="1-Click Theme Presets"
        description="Select a curated studio palette to apply immediately."
        icon={<Palette className="size-4" aria-hidden="true" />}
      >
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {theme.presets.map((preset) => {
            const active = activePreset === preset.id;
            const busy = applying === preset.id;
            const swatchText = contrastForeground(preset.swatch);
            return (
              <button
                key={preset.id}
                type="button"
                disabled={applying !== null}
                onClick={() =>
                  void applyPreset(preset.id, preset.label, preset.colors)
                }
                aria-pressed={active}
                className={`group relative flex cursor-pointer flex-col justify-between gap-3 rounded-xl border p-3.5 text-left transition-all duration-200 disabled:cursor-not-allowed disabled:opacity-60 ${
                  active
                    ? "border-primary bg-[color-mix(in_srgb,var(--primary)_10%,var(--card))] shadow-[0_10px_28px_color-mix(in_srgb,var(--primary)_18%,transparent)]"
                    : "border-border bg-background/60 hover:border-primary/70"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span
                      className="grid size-9 shrink-0 place-items-center rounded-lg border border-black/15 shadow-xs"
                      style={{ background: preset.swatch, color: swatchText }}
                    >
                      {busy ? (
                        <Loader2
                          className="size-4 animate-spin"
                          aria-hidden="true"
                        />
                      ) : active ? (
                        <Check className="size-4" aria-hidden="true" />
                      ) : null}
                    </span>
                    <div className="min-w-0">
                      <span className="block truncate text-sm font-bold">
                        {preset.label}
                      </span>
                      <span className="block truncate text-[11px] text-muted-foreground">
                        {preset.note}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 border-t border-border/70 pt-2.5">
                  <span className="flex items-center gap-1.5" aria-hidden="true">
                    <span
                      className="size-3.5 rounded-full border border-border"
                      style={{ background: preset.colors.bg }}
                    />
                    <span
                      className="size-3.5 rounded-full border border-border"
                      style={{ background: preset.colors.surface }}
                    />
                    <span
                      className="size-3.5 rounded-full border border-border"
                      style={{ background: preset.colors.ink }}
                    />
                    <span
                      className="size-3.5 rounded-full border border-border"
                      style={{ background: preset.colors.accent }}
                    />
                  </span>
                  <span
                    className={`font-mono text-[10px] font-semibold uppercase tracking-wider ${
                      active ? "text-primary" : "text-muted-foreground"
                    }`}
                  >
                    {active ? "Active" : preset.swatch}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </Card>

      <div className="grid min-w-0 gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(18rem,22rem)]">
        <Card
          title="Fine-Grained Color Tokens"
          description="Adjust any token below — changes auto-save and update your Studio UI live."
          icon={<Sparkles className="size-4" aria-hidden="true" />}
        >
          <div className="grid gap-4 sm:grid-cols-2">
            {COLOR_FIELDS.map((field) => {
              const id = `color-${field.key}`;
              const value = colors[field.key];
              const pickerHex = toPickerHex(value);
              return (
                <div
                  key={field.key}
                  className="flex min-w-0 flex-col gap-2 rounded-xl border border-border bg-background/55 p-3 transition-colors duration-150 focus-within:border-primary"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <Label htmlFor={id} className="text-xs font-semibold">
                        {field.label}
                      </Label>
                      <p className="text-[11px] text-muted-foreground">
                        {field.hint}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void copyColor(field.label, value)}
                      aria-label={`Copy ${field.label} value`}
                      className="inline-flex size-7 cursor-pointer items-center justify-center rounded-md text-muted-foreground transition-colors duration-150 hover:bg-accent hover:text-foreground"
                    >
                      <Copy className="size-3.5" aria-hidden="true" />
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    <label className="relative inline-flex size-9 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-lg border border-border shadow-xs">
                      <span
                        className="size-full"
                        style={{ background: value }}
                        aria-hidden="true"
                      />
                      <input
                        type="color"
                        aria-label={`${field.label} color picker`}
                        value={pickerHex}
                        onChange={(event) =>
                          update(field.key, event.target.value.toUpperCase())
                        }
                        className="absolute inset-0 size-full cursor-pointer opacity-0"
                      />
                    </label>
                    <Input
                      id={id}
                      value={value}
                      aria-invalid={Boolean(errors[field.key])}
                      onChange={(event) => update(field.key, event.target.value)}
                      className="h-9 font-mono text-xs"
                    />
                  </div>
                  <FieldMessage message={errors[field.key]} />
                </div>
              );
            })}
          </div>
        </Card>

        <Card
          title="Live Synced Mini-Stage"
          description="Real-time preview of your portfolio & brand emblem."
          icon={<Eye className="size-4" aria-hidden="true" />}
        >
          <div
            className="overflow-hidden rounded-2xl border p-4 transition-colors duration-200"
            style={{
              background: colors.bg,
              color: colors.ink,
              borderColor: colors.border,
            }}
            aria-label="Live color stage preview"
          >
            <div
              className="flex items-center justify-between gap-2 border-b pb-3"
              style={{ borderColor: colors.border }}
            >
              <div className="flex items-center gap-2">
                <BrandLogo size="sm" colorsOverride={colors} />
                <div className="leading-tight">
                  <p className="text-[11px] font-extrabold tracking-wider uppercase">
                    ABD <span style={{ color: colors.accent }}>ELRAHMAN</span>
                  </p>
                  <p
                    className="font-mono text-[9px] tracking-widest uppercase"
                    style={{ color: colors.muted }}
                  >
                    STUDIO 26
                  </p>
                </div>
              </div>
              <span
                className="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-mono text-[10px] font-semibold"
                style={{
                  borderColor: colors.border,
                  color: colors.accent,
                  background: colors.surface,
                }}
              >
                ● SYNCED
              </span>
            </div>

            <div className="mt-4 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p
                  className="font-mono text-[10px] font-bold tracking-widest uppercase"
                  style={{ color: colors.accent }}
                >
                  AVAILABLE FOR WORK
                </p>
                <p className="mt-1 text-xl font-black tracking-tight uppercase leading-[1.05]">
                  FRONT—END
                  <br />
                  <span style={{ color: colors.accent }}>ARCHITECT</span>
                </p>
                <p
                  className="mt-1.5 text-[11px] leading-4"
                  style={{ color: colors.muted }}
                >
                  Precision architecture meets kinetic 3D craft.
                </p>
              </div>

              <svg
                viewBox="0 0 80 80"
                className="size-16 shrink-0"
                fill="none"
                aria-hidden="true"
              >
                <circle
                  cx="40"
                  cy="40"
                  r="34"
                  stroke={colors.accent}
                  strokeOpacity="0.28"
                  strokeDasharray="4 4"
                />
                <ellipse
                  cx="40"
                  cy="40"
                  rx="26"
                  ry="13"
                  stroke={colors.accent}
                  strokeWidth="1.6"
                  transform="rotate(28 40 40)"
                />
                <ellipse
                  cx="40"
                  cy="40"
                  rx="26"
                  ry="13"
                  stroke={colors.ink}
                  strokeOpacity="0.55"
                  strokeWidth="1.4"
                  transform="rotate(-28 40 40)"
                />
                <circle cx="40" cy="40" r="5" fill={colors.accent} />
              </svg>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2">
              <div
                className="rounded-xl border p-2.5"
                style={{
                  background: colors.surface,
                  borderColor: colors.border,
                }}
              >
                <p
                  className="font-mono text-[9px]"
                  style={{ color: colors.accent }}
                >
                  001
                </p>
                <p className="mt-0.5 truncate text-xs font-bold">ELSEWEDY</p>
                <p
                  className="truncate text-[10px]"
                  style={{ color: colors.muted }}
                >
                  B2B E-Commerce
                </p>
              </div>
              <div
                className="rounded-xl border p-2.5"
                style={{
                  background: colors.surface,
                  borderColor: colors.border,
                }}
              >
                <p
                  className="font-mono text-[9px]"
                  style={{ color: colors.accent }}
                >
                  002
                </p>
                <p className="mt-0.5 truncate text-xs font-bold">TASHAFY</p>
                <p
                  className="truncate text-[10px]"
                  style={{ color: colors.muted }}
                >
                  AI Healthcare
                </p>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between gap-2">
              <span
                className="inline-flex rounded-full px-3.5 py-1.5 text-[11px] font-extrabold tracking-wide"
                style={{ background: colors.accent, color: onAccent }}
              >
                START A PROJECT
              </span>
              <span
                className="font-mono text-[10px]"
                style={{ color: colors.muted }}
              >
                {colors.accent.toUpperCase()}
              </span>
            </div>
          </div>
        </Card>
      </div>
    </section>
  );
}
