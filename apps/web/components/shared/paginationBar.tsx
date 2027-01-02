"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useI18n } from "@/store/portfolioStore";

interface PaginationBarProps {
  page: number;
  totalPages: number;
  totalItems: number;
  pageSize: number;
  onPageChange: (nextPage: number) => void;
  className?: string;
}

function buildPageList(page: number, totalPages: number): (number | "ellipsis")[] {
  if (totalPages <= 5) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }
  const items: (number | "ellipsis")[] = [1];
  const start = Math.max(2, page - 1);
  const end = Math.min(totalPages - 1, page + 1);
  if (start > 2) items.push("ellipsis");
  for (let i = start; i <= end; i += 1) {
    items.push(i);
  }
  if (end < totalPages - 1) items.push("ellipsis");
  items.push(totalPages);
  return items;
}

export function PaginationBar({
  page,
  totalPages,
  totalItems,
  pageSize,
  onPageChange,
  className = "",
}: PaginationBarProps) {
  const { t } = useI18n();
  if (totalPages <= 1) return null;

  const safePage = Math.max(1, Math.min(totalPages, page));
  const from = totalItems === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const to = Math.min(totalItems, safePage * pageSize);
  const pages = buildPageList(safePage, totalPages);

  return (
    <nav
      aria-label={t("pagination", "Pagination")}
      className={`flex flex-col items-center justify-center gap-3 sm:flex-row sm:justify-between sm:gap-4 ${className}`}
    >
      <div className="display-mono text-[11px] tracking-[0.16em] text-muted-foreground uppercase">
        {t("showing", "SHOWING")} {String(from).padStart(2, "0")} — {String(to).padStart(2, "0")} /{" "}
        {String(totalItems).padStart(2, "0")}
      </div>

      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => onPageChange(safePage - 1)}
          disabled={safePage <= 1}
          aria-label={t("prevPage", "Previous page")}
          className="inline-flex size-9 items-center justify-center rounded-full border border-border bg-card text-foreground transition-colors hover:border-primary hover:text-primary disabled:opacity-40 disabled:hover:border-border disabled:hover:text-foreground"
        >
          <ChevronLeft className="icon-dir size-4" aria-hidden="true" />
        </button>

        {pages.map((item, idx) =>
          item === "ellipsis" ? (
            <span
              key={`ellipsis-${idx}`}
              aria-hidden="true"
              className="display-mono px-1.5 text-xs text-muted-foreground"
            >
              …
            </span>
          ) : (
            <button
              key={item}
              type="button"
              onClick={() => onPageChange(item)}
              aria-current={item === safePage ? "page" : undefined}
              className={`display-mono inline-flex size-9 items-center justify-center rounded-full border text-xs font-bold transition-all ${
                item === safePage
                  ? "border-primary bg-primary text-primary-foreground shadow-[0_0_20px_-4px_var(--primary)]"
                  : "border-border bg-card text-foreground hover:border-primary/60 hover:text-primary"
              }`}
            >
              {String(item).padStart(2, "0")}
            </button>
          ),
        )}

        <button
          type="button"
          onClick={() => onPageChange(safePage + 1)}
          disabled={safePage >= totalPages}
          aria-label={t("nextPage", "Next page")}
          className="inline-flex size-9 items-center justify-center rounded-full border border-border bg-card text-foreground transition-colors hover:border-primary hover:text-primary disabled:opacity-40 disabled:hover:border-border disabled:hover:text-foreground"
        >
          <ChevronRight className="icon-dir size-4" aria-hidden="true" />
        </button>
      </div>
    </nav>
  );
}
