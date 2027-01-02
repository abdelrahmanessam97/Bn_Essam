"use client";

import type { HTMLAttributes, ReactNode } from "react";
import { useRef } from "react";
import { useReducedMotion } from "@/lib/useReducedMotion";
import { cn } from "@/lib/utils";
import { usePortfolioStore } from "@/store/portfolioStore";

export function TiltCard({
  children,
  className,
  maxTilt,
  cursorLabel,
  ...props
}: HTMLAttributes<HTMLDivElement> & {
  children: ReactNode;
  maxTilt?: number;
  cursorLabel?: string;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const reducedMotion = useReducedMotion();
  const configuredTilt = usePortfolioStore(
    (s) => s.theme?.motion.photoTilt ?? 8,
  );
  const tiltDeg = Math.min(maxTilt ?? configuredTilt, 14);

  return (
    <div
      ref={ref}
      data-cursor={cursorLabel}
      onPointerMove={(e) => {
        const el = ref.current;
        if (!el) return;
        const rect = el.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        el.style.setProperty("--mx", `${x}px`);
        el.style.setProperty("--my", `${y}px`);
        if (reducedMotion || tiltDeg <= 0) return;
        const nx = x / rect.width - 0.5;
        const ny = y / rect.height - 0.5;
        el.style.transform = `perspective(900px) rotateX(${(-ny * tiltDeg).toFixed(2)}deg) rotateY(${(nx * tiltDeg).toFixed(2)}deg)`;
      }}
      onPointerLeave={() => {
        const el = ref.current;
        if (!el) return;
        el.style.transform = "";
      }}
      className={cn("tilt-spot-card", className)}
      {...props}
    >
      {children}
    </div>
  );
}
