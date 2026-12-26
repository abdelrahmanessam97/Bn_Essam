"use client";

import { cn } from "cn";
import { useEffect, useId } from "react";
import { RemoteImage } from "@/components/shared/RemoteImage";
import { applyStudioThemeToDom } from "@/lib/themeDom";
import { useThemeStore } from "@/store/themeStore";
import type { ThemeColors } from "@/types/api";

const SIZE_MAP = {
  xs: "size-6 rounded-md",
  sm: "size-8 rounded-lg",
  md: "size-11 rounded-[14px]",
  lg: "size-14 rounded-2xl",
} as const;

export function BrandLogo({
  size = "sm",
  colorsOverride,
  logoUrlOverride,
  className,
}: {
  size?: keyof typeof SIZE_MAP;
  colorsOverride?: Partial<ThemeColors>;
  logoUrlOverride?: string | null;
  className?: string;
}) {
  const gradId = useId().replace(/:/g, "");
  const storedLogoUrl = useThemeStore((state) => state.logoUrl);
  const logoUrl =
    logoUrlOverride !== undefined ? logoUrlOverride : storedLogoUrl;

  const accent = colorsOverride?.accent ?? "var(--primary)";
  const bg = colorsOverride?.bg ?? "var(--background)";
  const ink = colorsOverride?.ink ?? "var(--foreground)";

  if (logoUrl) {
    return (
      <span
        className={cn(
          "inline-flex shrink-0 items-center justify-center overflow-hidden border border-primary/35 bg-card p-1",
          SIZE_MAP[size],
          className,
        )}
      >
        <RemoteImage
          src={logoUrl}
          alt="Brand logo"
          className="size-full object-contain"
        />
      </span>
    );
  }

  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center select-none",
        SIZE_MAP[size],
        className,
      )}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 48 48"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="size-full"
      >
        <defs>
          <linearGradient
            id={`aeGrad-${gradId}`}
            x1="4"
            y1="4"
            x2="44"
            y2="44"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor={accent} stopOpacity="0.34" />
            <stop offset="100%" stopColor={bg} stopOpacity="0.96" />
          </linearGradient>
        </defs>
        <rect
          x="2.5"
          y="2.5"
          width="43"
          height="43"
          rx="12"
          fill={`url(#aeGrad-${gradId})`}
          stroke={ink}
          strokeOpacity="0.24"
          strokeWidth="1.4"
        />
        <circle
          cx="24"
          cy="24"
          r="19"
          stroke={accent}
          strokeOpacity="0.48"
          strokeWidth="1"
          strokeDasharray="5 5"
          className="logo-orbit"
        />
        <path
          d="M10.5 34.5L19.5 13.5H23.2L28.2 26"
          stroke={accent}
          strokeOpacity="0.45"
          strokeWidth="3.2"
          strokeLinecap="square"
          transform="translate(1.4,1.4)"
        />
        <path
          d="M10.5 34.5L19.5 13.5H23.2L28.2 26"
          stroke={ink}
          strokeWidth="3.1"
          strokeLinecap="square"
        />
        <path
          d="M14 27.5H23.5"
          stroke={accent}
          strokeWidth="2.8"
          strokeLinecap="square"
        />
        <path
          d="M37.5 14.5H28.8V33.5H37.5"
          stroke={ink}
          strokeWidth="3.1"
          strokeLinecap="square"
        />
        <path
          d="M28.8 24H35.8"
          stroke={accent}
          strokeWidth="2.8"
          strokeLinecap="square"
        />
        <circle cx="38" cy="14.5" r="2.8" fill={accent} />
      </svg>
    </span>
  );
}

export function ThemeBootstrap() {
  const colors = useThemeStore((state) => state.colors);
  const logoUrl = useThemeStore((state) => state.logoUrl);

  useEffect(() => {
    const apply = () => {
      const state = useThemeStore.getState();
      applyStudioThemeToDom(state.colors, state.logoUrl);
    };
    if (useThemeStore.persist.hasHydrated()) {
      apply();
      return;
    }
    const unsub = useThemeStore.persist.onFinishHydration(() => {
      apply();
    });
    if (useThemeStore.persist.hasHydrated()) apply();
    return unsub;
  }, []);

  useEffect(() => {
    if (!useThemeStore.persist.hasHydrated()) return;
    applyStudioThemeToDom(colors, logoUrl);
  }, [colors, logoUrl]);

  return null;
}
