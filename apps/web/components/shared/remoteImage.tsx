"use client";

import type { ImgHTMLAttributes } from "react";
import { useState } from "react";
import { cn } from "@/lib/utils";

export function RemoteImage({
  src,
  alt,
  className,
  ...props
}: Omit<ImgHTMLAttributes<HTMLImageElement>, "src"> & {
  src?: string | null;
  alt: string;
}) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  if (!src || failedSrc === src) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={cn(
          "grid place-items-center border border-border bg-card/80 font-mono text-xs uppercase tracking-widest text-muted-foreground",
          className,
        )}
      >
        <span>AE // VISUAL</span>
      </div>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      loading="lazy"
      onError={() => setFailedSrc(src)}
      className={className}
      {...props}
    />
  );
}
