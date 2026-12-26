"use client";

import { BrandLogo } from "@/components/shared/brandLogo";
import { cn } from "cn";

export function MessageLogo({
  size = "sm",
  className,
}: {
  size?: "sm" | "md";
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center overflow-hidden rounded-[12px] border border-primary/30 bg-background p-0.5 shadow-[0_8px_18px_rgba(0,0,0,0.28)]",
        size === "md" ? "size-12" : "size-10",
        className,
      )}
      aria-hidden="true"
    >
      <BrandLogo size={size === "md" ? "sm" : "xs"} className="size-full rounded-[10px] border-0 p-0" />
    </span>
  );
}
