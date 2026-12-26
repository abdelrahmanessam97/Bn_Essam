"use client";

import { useId } from "react";
import { cn } from "cn";

export function AeLogo({
  className,
  decorative = false,
}: {
  className?: string;
  decorative?: boolean;
}) {
  const gradientId = `aeGrad${useId().replace(/:/g, "")}`;

  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn("text-foreground", className)}
      role={decorative ? undefined : "img"}
      aria-hidden={decorative ? true : undefined}
      aria-label={decorative ? undefined : "AE"}
    >
      <defs>
        <linearGradient id={gradientId} x1="4" y1="4" x2="44" y2="44" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FE6601" stopOpacity="0.32" />
          <stop offset="100%" stopColor="#050507" stopOpacity="0.95" />
        </linearGradient>
      </defs>
      <rect
        x="2.5"
        y="2.5"
        width="43"
        height="43"
        rx="12"
        fill={`url(#${gradientId})`}
        stroke="currentColor"
        strokeOpacity="0.24"
        strokeWidth="1.4"
      />
      <circle
        cx="24"
        cy="24"
        r="19"
        stroke="#FE6601"
        strokeOpacity="0.45"
        strokeWidth="1"
        strokeDasharray="5 5"
        className="ae-logo-orbit"
      />
      <path
        d="M10.5 34.5L19.5 13.5H23.2L28.2 26"
        stroke="#FE6601"
        strokeOpacity="0.45"
        strokeWidth="3.2"
        strokeLinecap="square"
        transform="translate(1.4,1.4)"
      />
      <path
        d="M10.5 34.5L19.5 13.5H23.2L28.2 26"
        stroke="currentColor"
        strokeWidth="3.1"
        strokeLinecap="square"
      />
      <path d="M14 27.5H23.5" stroke="#FE6601" strokeWidth="2.8" strokeLinecap="square" />
      <path
        d="M37.5 14.5H28.8V33.5H37.5"
        stroke="currentColor"
        strokeWidth="3.1"
        strokeLinecap="square"
      />
      <path d="M28.8 24H35.8" stroke="#FE6601" strokeWidth="2.8" strokeLinecap="square" />
      <circle cx="38" cy="14.5" r="2.8" fill="#FE6601" />
    </svg>
  );
}
