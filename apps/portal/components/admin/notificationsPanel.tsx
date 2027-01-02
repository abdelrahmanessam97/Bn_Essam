"use client";

import { ArrowRight, Bell, CheckCheck, Loader2, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { MessageLogo } from "@/components/shared/messageLogo";
import { Skeleton } from "@/components/ui/skeleton";
import { apiRequest, peekApiCache } from "@/lib/useApi";
import { notifyError, notifySuccess } from "@/lib/toast";
import type { NotificationItem, Pagination } from "@/types/api";

const ALERTS_PAGE_SIZE = 8;
const alertsPath = (page: number) =>
  `/notifications?page=${page}&limit=${ALERTS_PAGE_SIZE}`;

type NotificationsPage = {
  success: true;
  data: NotificationItem[];
  pagination: Pagination;
};

const timeFormatter = new Intl.DateTimeFormat("en", {
  month: "short",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

function formatAlertTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "Just now";
  const diffMinutes = Math.floor((Date.now() - date.getTime()) / 60000);
  if (diffMinutes < 1) return "Just now";
  if (diffMinutes < 60) return `${diffMinutes}m ago`;
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  return timeFormatter.format(date);
}

export function NotificationsBell({
  unread,
  onUnreadChange,
}: {
  unread: number;
  onUnreadChange: (count: number) => void;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [markingAll, setMarkingAll] = useState(false);
  const [markingId, setMarkingId] = useState<string | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [items, setItems] = useState<NotificationItem[] | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const loadAlertsRef = useRef<() => Promise<void>>(async () => {});

  useEffect(() => {
    function onPointerDown(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    window.addEventListener("mousedown", onPointerDown);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("mousedown", onPointerDown);
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  function applyFirstPage(result: NotificationsPage) {
    setItems(result.data);
    setPage(result.pagination.page);
    setHasMore(result.pagination.hasNext);
    const unreadLoaded = result.data.filter((item) => !item.read).length;
    if (unread === 0 && unreadLoaded > 0) {
      onUnreadChange(unreadLoaded);
    }
  }

  async function loadAlerts() {
    const cached = peekApiCache<NotificationsPage>(alertsPath(1));
    if (cached) {
      applyFirstPage(cached);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const result = await apiRequest<NotificationsPage>(alertsPath(1));
      applyFirstPage(result);
    } catch {
      setItems([]);
      setPage(1);
      setHasMore(false);
    } finally {
      setLoading(false);
    }
  }

  async function loadMoreAlerts() {
    if (loadingMore || !hasMore) return;
    setLoadingMore(true);
    try {
      const nextPage = page + 1;
      const result = await apiRequest<NotificationsPage>(alertsPath(nextPage));
      setItems((current) => {
        const seen = new Set((current ?? []).map((item) => item.id));
        return [
          ...(current ?? []),
          ...result.data.filter((item) => !seen.has(item.id)),
        ];
      });
      setPage(result.pagination.page);
      setHasMore(result.pagination.hasNext);
    } catch (reason) {
      notifyError(
        "Could not load more notifications",
        reason instanceof Error ? reason.message : undefined,
      );
    } finally {
      setLoadingMore(false);
    }
  }

  function toggleOpen() {
    const next = !open;
    setOpen(next);
    if (next) void loadAlerts();
  }

  useEffect(() => {
    loadAlertsRef.current = loadAlerts;
  });

  useEffect(() => {
    function onIncoming() {
      if (open) void loadAlertsRef.current();
    }
    window.addEventListener("portal-notification", onIncoming);
    return () => window.removeEventListener("portal-notification", onIncoming);
  }, [open]);

  async function handleOpenItem(item: NotificationItem) {
    if (!item.read) {
      setMarkingId(item.id);
      try {
        await apiRequest(`/notifications/${item.id}/read`, { method: "PATCH" });
        setItems((current) =>
          current
            ? current.map((n) => (n.id === item.id ? { ...n, read: true } : n))
            : current,
        );
        onUnreadChange(Math.max(0, unread - 1));
      } catch {
        // Still navigate to inbox even if read-state patch fails
      } finally {
        setMarkingId(null);
      }
    }
    setOpen(false);
    router.push("/inbox");
  }

  async function markAllRead() {
    setMarkingAll(true);
    try {
      await apiRequest("/notifications/read-all", { method: "PATCH" });
      setItems((current) =>
        current ? current.map((n) => ({ ...n, read: true })) : current,
      );
      onUnreadChange(0);
      notifySuccess("All clear", "Marked all notifications as read.");
    } catch (reason) {
      notifyError(
        "Could not mark notifications read",
        reason instanceof Error ? reason.message : undefined,
      );
    } finally {
      setMarkingAll(false);
    }
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={toggleOpen}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={
          unread > 0 ? `Notifications, ${unread} unread` : "Notifications"
        }
        className={`relative inline-flex size-10 cursor-pointer items-center justify-center rounded-[10px] border bg-background transition-colors duration-200 sm:size-9 ${
          open
            ? "border-primary text-foreground"
            : "border-border text-muted-foreground hover:border-primary hover:text-foreground"
        }`}
      >
        <Bell className="size-[17px]" aria-hidden="true" />
        {unread > 0 ? (
          <span className="absolute -right-1.5 -top-1.5 inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-primary px-1 text-[10px] font-extrabold text-primary-foreground">
            {unread > 99 ? "99+" : unread}
          </span>
        ) : null}
      </button>

      {open ? (
        <div
          role="dialog"
          aria-label="Notifications"
          className="fixed right-3 top-[62px] z-[95] w-[min(380px,calc(100vw-24px))] overflow-hidden rounded-[18px] border border-border bg-popover p-3.5 text-popover-foreground shadow-[0_24px_60px_rgba(0,0,0,0.55)] sm:absolute sm:right-0 sm:top-full sm:mt-2"
        >
          <div className="mb-3 flex items-start justify-between gap-3">
            <div>
              <p className="text-xs text-muted-foreground">Notifications</p>
              <p className="text-xl font-bold tracking-tight text-foreground">
                {unread > 0 ? `${unread} new` : "All clear"}
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              {unread > 0 ? (
                <button
                  type="button"
                  disabled={markingAll}
                  onClick={() => void markAllRead()}
                  className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-[10px] border border-border bg-card px-2.5 text-xs font-medium text-muted-foreground transition-colors duration-150 hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {markingAll ? (
                    <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <CheckCheck className="size-3.5" aria-hidden="true" />
                  )}
                  <span>Mark read</span>
                </button>
              ) : null}
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close notifications"
                className="inline-flex size-9 cursor-pointer items-center justify-center rounded-[10px] border border-border bg-card text-muted-foreground transition-colors duration-150 hover:border-primary hover:text-foreground"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="max-h-[min(58vh,420px)] space-y-2 overflow-y-auto overscroll-contain pr-0.5">
            {loading && !items ? (
              <>
                <Skeleton className="h-[84px] w-full rounded-[14px]" />
                <Skeleton className="h-[84px] w-full rounded-[14px]" />
              </>
            ) : !items || items.length === 0 ? (
              <p className="py-3 text-xs text-muted-foreground">
                Nothing waiting.
              </p>
            ) : (
              <>
                {items.map((item) => {
                  const isBusy = markingId === item.id;
                  return (
                    <div
                      key={item.id}
                      className={`flex items-start gap-2.5 rounded-[14px] border p-3 transition-colors duration-150 ${
                        item.read
                          ? "border-border bg-card/70 opacity-80 hover:border-primary/60"
                          : "border-primary/35 bg-card hover:border-primary"
                      }`}
                    >
                      <MessageLogo className="mt-0.5" />
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleOpenItem(item)}
                        className="min-w-0 flex-1 cursor-pointer text-left"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="flex min-w-0 items-center gap-2">
                            {!item.read ? (
                              <span
                                className="size-2 shrink-0 rounded-full bg-primary"
                                aria-label="Unread"
                              />
                            ) : null}
                            <span className="truncate text-sm font-bold leading-5 text-foreground">
                              {item.title}
                            </span>
                          </span>
                          {isBusy ? (
                            <Loader2
                              className="size-3.5 shrink-0 animate-spin text-primary"
                              aria-hidden="true"
                            />
                          ) : null}
                        </div>
                        <p className="line-clamp-2 pt-1 text-xs leading-5 text-muted-foreground">
                          {item.body}
                        </p>
                        <p className="pt-1.5 text-[11px] font-semibold text-primary">
                          {formatAlertTime(item.createdAt)}
                        </p>
                      </button>
                    </div>
                  );
                })}
                {hasMore ? (
                  <button
                    type="button"
                    disabled={loadingMore}
                    onClick={() => void loadMoreAlerts()}
                    className="flex h-10 w-full cursor-pointer items-center justify-center gap-1.5 rounded-[14px] border border-border bg-card text-xs font-medium text-muted-foreground transition-colors duration-150 hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {loadingMore ? (
                      <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
                    ) : null}
                    <span>{loadingMore ? "Loading" : "Read more"}</span>
                  </button>
                ) : null}
              </>
            )}
          </div>

          <div className="mt-3 border-t border-border pt-2.5">
            <Link
              href="/inbox"
              onClick={() => setOpen(false)}
              className="flex cursor-pointer items-center justify-between rounded-lg px-2 py-1.5 text-xs font-medium text-muted-foreground transition-colors duration-150 hover:bg-accent hover:text-primary"
            >
              <span>Open Messages Inbox</span>
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      ) : null}
    </div>
  );
}
