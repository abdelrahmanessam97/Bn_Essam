"use client";

import { useId } from "react";
import { RemoteImage } from "@/components/shared/remoteImage";
import { cn } from "@/lib/utils";

const SIZE_MAP = {
  sm: "size-8 rounded-lg",
  md: "size-10 rounded-[12px]",
  lg: "size-12 rounded-2xl",
} as const;

export function BrandLogo({
  logoUrl,
  size = "md",
  className,
}: {
  logoUrl?: string | null;
  size?: keyof typeof SIZE_MAP;
  className?: string;
}) {
  const gradId = useId().replace(/:/g, "");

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
            <stop offset="0%" stopColor="var(--primary)" stopOpacity="0.34" />
            <stop offset="100%" stopColor="var(--background)" stopOpacity="0.96" />
          </linearGradient>
        </defs>
        <rect
          x="2.5"
          y="2.5"
          width="43"
          height="43"
          rx="12"
          fill={`url(#aeGrad-${gradId})`}
          stroke="var(--foreground)"
          strokeOpacity="0.24"
          strokeWidth="1.4"
        />
        <circle
          cx="24"
          cy="24"
          r="19"
          stroke="var(--primary)"
          strokeOpacity="0.48"
          strokeWidth="1"
          strokeDasharray="5 5"
          className="logo-orbit"
        />
        <path
          d="M10.5 34.5L19.5 13.5H23.2L28.2 26"
          stroke="var(--primary)"
          strokeOpacity="0.45"
          strokeWidth="3.2"
          strokeLinecap="square"
          transform="translate(1.4,1.4)"
        />
        <path
          d="M10.5 34.5L19.5 13.5H23.2L28.2 26"
          stroke="var(--foreground)"
          strokeWidth="3.1"
          strokeLinecap="square"
        />
        <path
          d="M14 27.5H23.5"
          stroke="var(--primary)"
          strokeWidth="2.8"
          strokeLinecap="square"
        />
        <path
          d="M37.5 14.5H28.8V33.5H37.5"
          stroke="var(--foreground)"
          strokeWidth="3.1"
          strokeLinecap="square"
        />
        <path
          d="M28.8 24H35.8"
          stroke="var(--primary)"
          strokeWidth="2.8"
          strokeLinecap="square"
        />
        <circle cx="38" cy="14.5" r="2.8" fill="var(--primary)" />
      </svg>
    </span>
  );
}
