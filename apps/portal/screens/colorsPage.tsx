"use client";

import {
  Check,
  Copy,
  Eye,
  Palette,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import {
  memo,
  startTransition,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { BrandLogo } from "@/components/shared/brandLogo";
import { FieldMessage } from "@/components/shared/fieldMessage";
import {
  Card,
  ErrorBanner,
  PageHeader,
  SaveDirtyButton,
} from "@/components/shared/pageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { apiRequest, applyFieldErrors } from "@/lib/api";
import { themeColorsSchema } from "@/lib/schemas";
import {
  applyStudioThemeToDom,
  contrastForeground,
  parseRgb,
} from "@/lib/themeDom";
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
const SCRUB_RELEASE_MS = 180;

function normalizeColor(value: string): string {
  return value.trim().toLowerCase();
}

function colorsEqual(a: ThemeColors, b: ThemeColors): boolean {
  return COLOR_FIELDS.every(
    ({ key }) => normalizeColor(a[key]) === normalizeColor(b[key]),
  );
}

function findMatchingPreset(
  presets: ThemeSettings["presets"],
  colors: ThemeColors,
): string | null {
  const match = presets.find((preset) => colorsEqual(preset.colors, colors));
  return match?.id ?? null;
}

function toPickerHex(value: string): string {
  if (HEX6.test(value.trim())) return value.trim().toLowerCase();
  const { r, g, b } = parseRgb(value);
  const hex = (n: number) => n.toString(16).padStart(2, "0");
  return `#${hex(r)}${hex(g)}${hex(b)}`;
}

const ColorPickerSwatch = memo(function ColorPickerSwatch({
  fieldKey,
  label,
  displayColor,
  pickerHex,
  onPick,
}: {
  fieldKey: keyof ThemeColors;
  label: string;
  displayColor: string;
  pickerHex: string;
  onPick: (key: keyof ThemeColors, hex: string) => void;
}) {
  const swatchRef = useRef<HTMLSpanElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const lastEmittedRef = useRef(pickerHex.toLowerCase());

  useEffect(() => {
    if (swatchRef.current) {
      swatchRef.current.style.background = displayColor;
    }
  }, [displayColor]);

  useEffect(() => {
    const normalized = pickerHex.toLowerCase();
    if (inputRef.current && normalized !== lastEmittedRef.current) {
      lastEmittedRef.current = normalized;
      inputRef.current.value = normalized;
    }
  }, [pickerHex]);

  return (
    <label className="relative inline-flex size-9 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-lg border border-border shadow-xs">
      <span
        ref={swatchRef}
        className="size-full"
        style={{ background: displayColor }}
        aria-hidden="true"
      />
      <input
        ref={inputRef}
        type="color"
        aria-label={`${label} color picker`}
        defaultValue={pickerHex}
        onChange={(event) => {
          const raw = event.target.value;
          lastEmittedRef.current = raw.toLowerCase();
          if (swatchRef.current) {
            swatchRef.current.style.background = raw;
          }
          onPick(fieldKey, raw.toUpperCase());
        }}
        className="absolute inset-0 size-full cursor-pointer opacity-0"
      />
    </label>
  );
});

export function ColorsPage() {
  const { data, loading, error, reload, mutate } = useRemote<{
    success: true;
    data: ThemeSettings;
  }>("/theme");

  if (loading && !data) {
    return (
      <section role="status" aria-busy="true" className="grid min-w-0 gap-5">
        <span className="sr-only">Loading colors…</span>
        <PageHeader
          title="Colors & Studio Theme"
          description="Preview presets and fine-grained color tokens live across your Studio, then click Save changes to sync with your Portfolio Website."
          actions={<Skeleton className="h-10 w-32 rounded-lg" />}
        />
        <Card
          title="Theme Presets"
          description="Select a curated studio palette to preview live, then save to sync."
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
            description="Adjust any token below to preview live across your Studio UI, then click Save changes to sync."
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
            title="Live Mini-Stage"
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

  return (
    <ColorsBody
      theme={data.data}
      onSynced={(nextTheme) =>
        mutate((current) => ({ ...current, data: nextTheme }))
      }
    />
  );
}

function ColorsBody({
  theme,
  onSynced,
}: {
  theme: ThemeSettings;
  onSynced: (next: ThemeSettings) => void;
}) {
  const setStudioTheme = useThemeStore((state) => state.setTheme);
  const logoUrl = useThemeStore((state) => state.logoUrl);

  const [savedColors, setSavedColors] = useState<ThemeColors>(theme.colors);
  const [savedPreset, setSavedPreset] = useState(theme.activePreset);
  const [colors, setColors] = useState<ThemeColors>(theme.colors);
  const [activePreset, setActivePreset] = useState(theme.activePreset);
  const [errors, setErrors] = useState<
    Partial<Record<keyof ThemeColors, string>>
  >({});
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const lastSyncedAtRef = useRef(theme.updatedAt);
  const savedColorsRef = useRef(theme.colors);
  const savedPresetRef = useRef(theme.activePreset);
  const draftColorsRef = useRef(theme.colors);
  const logoUrlRef = useRef(logoUrl);
  const presetsRef = useRef(theme.presets);
  const rafRef = useRef<number | null>(null);
  const scrubTimerRef = useRef<number | null>(null);

  useEffect(() => {
    savedColorsRef.current = savedColors;
    savedPresetRef.current = savedPreset;
    logoUrlRef.current = logoUrl;
    presetsRef.current = theme.presets;
  }, [savedColors, savedPreset, logoUrl, theme.presets]);

  useEffect(() => {
    if (theme.updatedAt === lastSyncedAtRef.current) return;
    lastSyncedAtRef.current = theme.updatedAt;
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    draftColorsRef.current = theme.colors;
    savedColorsRef.current = theme.colors;
    savedPresetRef.current = theme.activePreset;
    setSavedColors(theme.colors);
    setSavedPreset(theme.activePreset);
    setColors(theme.colors);
    setActivePreset(theme.activePreset);
    setErrors({});
    setSaveError(null);
    setStudioTheme(theme.colors, theme.activePreset);
  }, [theme.updatedAt, theme.colors, theme.activePreset, setStudioTheme]);

  useEffect(() => {
    setStudioTheme(theme.colors, theme.activePreset);
    return () => {
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
      if (scrubTimerRef.current !== null) {
        window.clearTimeout(scrubTimerRef.current);
      }
      document.documentElement.removeAttribute("data-theme-scrubbing");
      applyStudioThemeToDom(savedColorsRef.current, logoUrlRef.current);
    };
    // Initial theme setup and revert of any unsaved live preview on unmount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const markThemeScrubbing = useCallback(() => {
    document.documentElement.setAttribute("data-theme-scrubbing", "true");
    if (scrubTimerRef.current !== null) {
      window.clearTimeout(scrubTimerRef.current);
    }
    scrubTimerRef.current = window.setTimeout(() => {
      scrubTimerRef.current = null;
      document.documentElement.removeAttribute("data-theme-scrubbing");
    }, SCRUB_RELEASE_MS);
  }, []);

  const handlePickerChange = useCallback(
    (key: keyof ThemeColors, hex: string) => {
      const next = { ...draftColorsRef.current, [key]: hex };
      draftColorsRef.current = next;
      markThemeScrubbing();

      if (rafRef.current === null) {
        rafRef.current = window.requestAnimationFrame(() => {
          rafRef.current = null;
          const latest = draftColorsRef.current;
          const latestPreset = colorsEqual(latest, savedColorsRef.current)
            ? savedPresetRef.current
            : (findMatchingPreset(presetsRef.current, latest) ?? "custom");

          applyStudioThemeToDom(latest, logoUrlRef.current);
          startTransition(() => {
            setColors(latest);
            setActivePreset(latestPreset);
            setErrors({});
            setSaveError(null);
          });
        });
      }
    },
    [markThemeScrubbing],
  );

  function handleTextChange(key: keyof ThemeColors, value: string) {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }

    const next = { ...draftColorsRef.current, [key]: value };
    draftColorsRef.current = next;

    const matchedPreset = colorsEqual(next, savedColorsRef.current)
      ? savedPresetRef.current
      : (findMatchingPreset(theme.presets, next) ?? "custom");

    setColors(next);
    setActivePreset(matchedPreset);
    setSaveError(null);

    const parsed = themeColorsSchema.safeParse(next);
    if (!parsed.success) {
      const nextErrors: Partial<Record<keyof ThemeColors, string>> = {};
      for (const issue of parsed.error.issues) {
        nextErrors[issue.path[0] as keyof ThemeColors] = issue.message;
      }
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    applyStudioThemeToDom(parsed.data, logoUrl);
  }

  function selectPreset(id: string, presetColors: ThemeColors) {
    if (saving) return;
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }

    draftColorsRef.current = presetColors;
    setColors(presetColors);
    setActivePreset(id);
    setErrors({});
    setSaveError(null);
    applyStudioThemeToDom(presetColors, logoUrl);
  }

  async function saveChanges() {
    if (saving) return;
    const hadPendingRaf = rafRef.current !== null;
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }

    const currentDraft = draftColorsRef.current;
    const effectivePreset = hadPendingRaf
      ? colorsEqual(currentDraft, savedColorsRef.current)
        ? savedPresetRef.current
        : (findMatchingPreset(theme.presets, currentDraft) ?? "custom")
      : activePreset;
    const currentDirty =
      !colorsEqual(currentDraft, savedColorsRef.current) ||
      effectivePreset !== savedPresetRef.current;
    if (!currentDirty && !saveError) return;

    const parsed = themeColorsSchema.safeParse(currentDraft);
    if (!parsed.success) {
      const nextErrors: Partial<Record<keyof ThemeColors, string>> = {};
      for (const issue of parsed.error.issues) {
        nextErrors[issue.path[0] as keyof ThemeColors] = issue.message;
      }
      setErrors(nextErrors);
      const firstInvalidKey = parsed.error.issues[0]?.path[0];
      if (typeof firstInvalidKey === "string") {
        document.getElementById(`color-${firstInvalidKey}`)?.focus();
      }
      notifyError("Check the highlighted color tokens");
      return;
    }

    setErrors({});
    setSaveError(null);
    setSaving(true);

    try {
      const matchingPreset = theme.presets.find(
        (preset) =>
          preset.id === effectivePreset &&
          colorsEqual(preset.colors, parsed.data),
      );

      const response = matchingPreset
        ? await apiRequest<{ success: true; data: ThemeSettings }>(
            `/theme/presets/${matchingPreset.id}`,
            { method: "POST" },
          )
        : await apiRequest<{ success: true; data: ThemeSettings }>("/theme", {
            method: "PATCH",
            body: { activePreset: effectivePreset, colors: parsed.data },
          });

      const synced = response.data;
      lastSyncedAtRef.current = synced.updatedAt;
      draftColorsRef.current = synced.colors;
      savedColorsRef.current = synced.colors;
      savedPresetRef.current = synced.activePreset;
      setSavedColors(synced.colors);
      setSavedPreset(synced.activePreset);
      setColors(synced.colors);
      setActivePreset(synced.activePreset);
      setStudioTheme(synced.colors, synced.activePreset);
      applyStudioThemeToDom(synced.colors, logoUrl, { immediateAssets: true });
      onSynced(synced);
      notifySuccess(
        "Colors synced",
        matchingPreset
          ? `${matchingPreset.label} is now synced across Studio & Web.`
          : "Custom palette is now synced across Studio & Web.",
      );
    } catch (reason) {
      const message = applyFieldErrors(reason, (field, issue) => {
        const key = field.split(".").pop() as keyof ThemeColors;
        setErrors((current) => ({ ...current, [key]: issue.message }));
      });
      setSaveError(message ?? "Could not sync colors. Please try again.");
      notifyError("Could not sync colors", message ?? undefined);
    } finally {
      setSaving(false);
    }
  }

  function revertChanges() {
    if (saving) return;
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }

    draftColorsRef.current = savedColorsRef.current;
    setColors(savedColorsRef.current);
    setActivePreset(savedPresetRef.current);
    setErrors({});
    setSaveError(null);
    applyStudioThemeToDom(savedColorsRef.current, logoUrl);
  }

  async function copyColor(label: string, value: string) {
    try {
      await navigator.clipboard.writeText(value);
      notifySuccess("Copied", `${label}: ${value}`);
    } catch {
      notifyError("Could not copy color");
    }
  }

  const isDirty =
    !colorsEqual(colors, savedColors) || activePreset !== savedPreset;
  const hasFieldErrors = Object.values(errors).some(Boolean);
  const canSave = isDirty || Boolean(saveError);
  const showRevert = isDirty || hasFieldErrors || Boolean(saveError);

  const onAccent = contrastForeground(colors.accent);

  const stageStatus = saving
    ? { label: "SAVING…", color: colors.accent, pulse: true }
    : hasFieldErrors
      ? { label: "CHECK FIELDS", color: "#F59E0B", pulse: false }
      : saveError
        ? { label: "SYNC FAILED", color: "#EF4444", pulse: false }
        : isDirty
          ? { label: "UNSAVED", color: colors.muted, pulse: true }
          : { label: "SYNCED", color: colors.accent, pulse: false };

  return (
    <section className="grid min-w-0 gap-5">
      <PageHeader
        title="Colors & Studio Theme"
        description="Preview presets and fine-grained color tokens live across your Studio, then click Save changes to sync with your Portfolio Website."
        actions={
          <>
            {showRevert ? (
              <Button
                type="button"
                variant="outline"
                size="lg"
                disabled={saving}
                onClick={revertChanges}
              >
                <RotateCcw className="size-4" aria-hidden="true" />
                Revert
              </Button>
            ) : null}

            <SaveDirtyButton
              dirty={canSave}
              saving={saving}
              label={saveError ? "Retry save" : "Save changes"}
              savedLabel="Synced"
              onClick={() => void saveChanges()}
            />
          </>
        }
      />

      {saveError ? (
        <ErrorBanner
          message={saveError}
          onRetry={() => void saveChanges()}
        />
      ) : null}

      <Card
        title="Theme Presets"
        description="Select a curated studio palette to preview live, then click Save changes to sync."
        icon={<Palette className="size-4" aria-hidden="true" />}
      >
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {theme.presets.map((preset) => {
            const selected = activePreset === preset.id;
            const isSavedPreset =
              savedPreset === preset.id && !isDirty;
            const swatchText = contrastForeground(preset.swatch);
            return (
              <button
                key={preset.id}
                type="button"
                disabled={saving}
                onClick={() => selectPreset(preset.id, preset.colors)}
                aria-pressed={selected}
                className={`group relative flex cursor-pointer flex-col justify-between gap-3 rounded-xl border p-3.5 text-left transition-[border-color,background-color,box-shadow] duration-200 disabled:cursor-not-allowed disabled:opacity-60 ${
                  selected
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
                      {selected ? (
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
                      selected ? "text-primary" : "text-muted-foreground"
                    }`}
                  >
                    {isSavedPreset
                      ? "Active"
                      : selected
                        ? "Preview"
                        : preset.swatch}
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
          description="Adjust any token below to preview live across your Studio UI, then click Save changes to sync."
          icon={<Sparkles className="size-4" aria-hidden="true" />}
        >
          <form
            onSubmit={(event) => {
              event.preventDefault();
              void saveChanges();
            }}
            className="grid gap-4 sm:grid-cols-2"
          >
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
                    <ColorPickerSwatch
                      fieldKey={field.key}
                      label={field.label}
                      displayColor={value}
                      pickerHex={pickerHex}
                      onPick={handlePickerChange}
                    />
                    <Input
                      id={id}
                      value={value}
                      disabled={saving}
                      aria-invalid={Boolean(errors[field.key])}
                      onChange={(event) =>
                        handleTextChange(field.key, event.target.value)
                      }
                      className="h-9 font-mono text-xs"
                    />
                  </div>
                  <FieldMessage message={errors[field.key]} />
                </div>
              );
            })}
            <button type="submit" className="sr-only" tabIndex={-1}>
              Save color changes
            </button>
          </form>
        </Card>

        <Card
          title="Live Mini-Stage"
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
                role="status"
                aria-live="polite"
                className="inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 font-mono text-[10px] font-semibold"
                style={{
                  borderColor: colors.border,
                  color: stageStatus.color,
                  background: colors.surface,
                }}
              >
                <span
                  className={stageStatus.pulse ? "animate-pulse" : undefined}
                  aria-hidden="true"
                >
                  ●
                </span>
                {stageStatus.label}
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
