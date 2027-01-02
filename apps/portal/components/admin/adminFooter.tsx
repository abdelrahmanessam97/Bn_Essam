"use client";

import { ExternalLink } from "lucide-react";
import Link from "next/link";
import { BrandLogo } from "@/components/shared/brandLogo";
const portfolioUrl =
  process.env.NEXT_PUBLIC_PORTFOLIO_URL ?? "http://localhost:3001";

export function AdminFooter() {
  const year = new Date().getFullYear();

  return (
    <footer className="sticky bottom-0 z-10 mt-auto border-t border-border bg-background/95 py-3 backdrop-blur-md text-xs text-muted-foreground">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex items-center gap-2.5">
          <BrandLogo size="xs" />
          <p className="truncate">
            <span className="font-semibold text-foreground">
              Abd Elrahman Essam
            </span>{" "}
            · Studio Control Center · © {year}
          </p>
        </div>

        <nav
          aria-label="Studio footer links"
          className="flex flex-wrap items-center gap-x-4 gap-y-1.5"
        >
          <Link
            href="/overview"
            className="cursor-pointer transition-colors duration-150 hover:text-primary"
          >
            Overview
          </Link>
          <Link
            href="/colors"
            className="cursor-pointer transition-colors duration-150 hover:text-primary"
          >
            Colors
          </Link>
          <Link
            href="/media"
            className="cursor-pointer transition-colors duration-150 hover:text-primary"
          >
            Media &amp; Résumé
          </Link>
          <Link
            href="/sections/footer"
            className="cursor-pointer transition-colors duration-150 hover:text-primary"
          >
            Site Footer
          </Link>
          <a
            href={portfolioUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex cursor-pointer items-center gap-1 font-medium text-foreground transition-colors duration-150 hover:text-primary"
          >
            <span>Live Portfolio</span>
            <ExternalLink className="size-3" aria-hidden="true" />
          </a>
        </nav>
      </div>
    </footer>
  );
}
