"use client";

import { ErrorBanner, PageHeader } from "@/components/shared/pageHeader";
import type { SettingSpec } from "@/components/shared/settingsFields";
import {
  ThemeGroupCard,
  ThemeGroupSkeletonCard,
} from "@/components/shared/themeGroupCard";
import { useRemote } from "@/lib/useRemote";
import type { ThemeSettings } from "@/types/api";

const SCROLL_SPECS: SettingSpec[] = [
  { key: "scrollFx", label: "Reveal effect", type: "select", options: ["kinetic", "fade-up", "mask", "blur", "zoom", "slide", "tilt3d", "none"] },
  { key: "smoothLerp", label: "Smooth scroll lerp", type: "number", min: 0.01, max: 1, step: 0.005 },
  { key: "wheelMultiplier", label: "Wheel multiplier", type: "number", min: 0.2, max: 3, step: 0.1 },
  { key: "scrollPower", label: "3D scroll power", type: "number", min: 0, max: 3, step: 0.1 },
  { key: "smoothScroll", label: "Smooth scroll", type: "switch" },
  { key: "progressBar", label: "Progress bar", type: "switch" },
  { key: "sectionRail", label: "Section rail", type: "switch" },
  { key: "parallax", label: "Parallax", type: "switch" },
  { key: "velocitySkew", label: "Velocity skew", type: "switch" },
  { key: "scrollMarquee", label: "Scroll marquee", type: "switch" },
  { key: "scroll3d", label: "Scroll 3D depth", type: "switch" },
  { key: "photoScroll", label: "Photo scroll motion", type: "switch" },
];

const CURSOR_SPECS: SettingSpec[] = [
  { key: "cursorMode", label: "Cursor style", type: "select", options: ["morph", "dot", "ring", "none"] },
  { key: "clickMode", label: "Click effect", type: "select", options: ["full", "spark", "ripple", "none"] },
  { key: "cursorSpeed", label: "Cursor speed", type: "number", min: 0.05, max: 1, step: 0.01 },
  { key: "clickSpark", label: "Click sparks", type: "switch" },
  { key: "floatingDock", label: "Floating dock", type: "switch" },
  { key: "langSwitcher", label: "Language switcher", type: "switch" },
  { key: "cmdPalette", label: "Command palette", type: "switch" },
];

const SCENE_SPECS: SettingSpec[] = [
  { key: "shape3D", label: "3D shape", type: "select", options: ["torusKnot", "icosahedron", "sphere", "cube"] },
  { key: "shaderBg", label: "Background shader", type: "select", options: ["aurora", "grid", "noise", "none"] },
  { key: "speed3D", label: "3D speed", type: "number", min: 0, max: 5, step: 0.1 },
  { key: "showProjectImages", label: "Show project images", type: "switch" },
];

export function ScrollPage() {
  const { data, loading, error, reload } = useRemote<{
    success: true;
    data: ThemeSettings;
  }>("/theme");

  if (error && !data && !loading) {
    return (
      <section className="grid min-w-0 gap-5">
        <PageHeader
          title="Scroll, Cursor & Click"
          description="Change scroll, cursor, and 3D options, then save each group."
        />
        <ErrorBanner message={error} onRetry={reload} />
      </section>
    );
  }

  const theme = data?.data;

  return (
    <section className="grid min-w-0 gap-5">
      <PageHeader
        title="Scroll, Cursor & Click"
        description="Change scroll, cursor, and 3D options, then save each group."
      />
      {loading && !theme ? (
        <>
          <ThemeGroupSkeletonCard
            title="Scroll"
            description="Reveal, smooth scrolling, and depth."
            specs={SCROLL_SPECS}
          />
          <ThemeGroupSkeletonCard
            title="Cursor & click"
            description="Pointer behavior and floating controls."
            specs={CURSOR_SPECS}
          />
          <ThemeGroupSkeletonCard
            title="3D stage"
            description="Hero 3D shape and background shader."
            specs={SCENE_SPECS}
          />
        </>
      ) : theme ? (
        <>
          <ThemeGroupCard
            group="scroll"
            title="Scroll"
            description="Reveal, smooth scrolling, and depth."
            specs={SCROLL_SPECS}
            initial={theme.scroll}
          />
          <ThemeGroupCard
            group="cursor"
            title="Cursor & click"
            description="Pointer behavior and floating controls."
            specs={CURSOR_SPECS}
            initial={theme.cursor}
          />
          <ThemeGroupCard
            group="scene3d"
            title="3D stage"
            description="Hero 3D shape and background shader."
            specs={SCENE_SPECS}
            initial={theme.scene3d}
          />
        </>
      ) : null}
    </section>
  );
}
