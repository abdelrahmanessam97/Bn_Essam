"use client";

import { Loader2, Mail, MailOpen } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { ConfirmButton } from "@/components/shared/confirmButton";
import { MessageLogo } from "@/components/shared/messageLogo";
import { ErrorBanner, PageHeader } from "@/components/shared/pageHeader";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { apiRequest, peekApiCache } from "@/lib/useApi";
import { notifyError, notifySuccess } from "@/lib/toast";
import type { MessageData, Pagination } from "@/types/api";

type Filter = "all" | "unread" | "read";

type MessagesPage = {
  success: true;
  data: MessageData[];
  pagination: Pagination;
};

const FILTERS: { id: Filter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "unread", label: "Unread" },
  { id: "read", label: "Read" },
];

const PAGE_SIZE = 20;
const dateFormat = new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short" });

function messagesPath(page: number, filter: Filter): string {
  const readQuery = filter === "all" ? "" : `&read=${filter === "read"}`;
  return `/messages?page=${page}&limit=${PAGE_SIZE}${readQuery}`;
}

function formatDate(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : dateFormat.format(date);
}

function messageTitle(message: MessageData): string {
  return message.subject.trim() || message.name;
}

function messageFrom(message: MessageData): string {
  return message.subject.trim() ? message.name : message.email;
}

function messagePreview(message: MessageData): string {
  return message.message.trim();
}

export function InboxPage() {
  const [filter, setFilter] = useState<Filter>("all");
  const cached = peekApiCache<MessagesPage>(messagesPath(1, "all"));
  const [page, setPage] = useState(cached?.pagination.page ?? 1);
  const [messages, setMessages] = useState<MessageData[]>(cached?.data ?? []);
  const [pagination, setPagination] = useState<Pagination | null>(cached?.pagination ?? null);
  const [selectedId, setSelectedId] = useState<string | null>(cached?.data[0]?.id ?? null);
  const [loading, setLoading] = useState(!cached);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [deletingAll, setDeletingAll] = useState(false);
  const listRef = useRef<HTMLDivElement | null>(null);
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const selected = messages.find((item) => item.id === selectedId) ?? messages[0] ?? null;
  const hasMore = Boolean(pagination?.hasNext);
  const total = pagination?.total ?? messages.length;

  const loadPage = useCallback(async (nextPage: number, nextFilter: Filter, append: boolean) => {
    if (append) setLoadingMore(true);
    else setLoading(true);
    setError(null);
    try {
      const result = await apiRequest<MessagesPage>(messagesPath(nextPage, nextFilter));
      setMessages((current) => {
        if (!append) return result.data;
        const seen = new Set(current.map((item) => item.id));
        return [...current, ...result.data.filter((item) => !seen.has(item.id))];
      });
      setPagination(result.pagination);
      setPage(result.pagination.page);
      if (!append) setSelectedId(result.data[0]?.id ?? null);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not load messages.");
      if (!append) {
        setMessages([]);
        setPagination(null);
      }
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, []);

  useEffect(() => {
    if (peekApiCache<MessagesPage>(messagesPath(1, filter))) return;
    queueMicrotask(() => {
      void loadPage(1, filter, false);
    });
  }, [filter, loadPage]);

  useEffect(() => {
    function onIncoming() {
      void loadPage(1, filter, false);
    }
    window.addEventListener("portal-notification", onIncoming);
    return () => window.removeEventListener("portal-notification", onIncoming);
  }, [filter, loadPage]);

  useEffect(() => {
    const root = listRef.current;
    const sentinel = sentinelRef.current;
    if (!root || !sentinel || !hasMore || loading || loadingMore) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) void loadPage(page + 1, filter, true);
      },
      { root, rootMargin: "80px" },
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [filter, hasMore, loadPage, loading, loadingMore, page, messages.length]);

  function changeFilter(next: Filter) {
    setFilter(next);
    setPage(1);
    const hit = peekApiCache<MessagesPage>(messagesPath(1, next));
    if (hit) {
      setMessages(hit.data);
      setPagination(hit.pagination);
      setPage(hit.pagination.page);
      setSelectedId(hit.data[0]?.id ?? null);
      setLoading(false);
      setError(null);
      return;
    }
    setMessages([]);
    setPagination(null);
    setSelectedId(null);
    setLoading(true);
    setError(null);
  }

  async function setRead(message: MessageData, read: boolean) {
    setTogglingId(message.id);
    try {
      await apiRequest(`/messages/${message.id}/read`, { method: "PATCH", body: { read } });
      notifySuccess(read ? "Marked as read" : "Marked as unread", messageTitle(message));
      setMessages((current) =>
        current
          .map((item) => (item.id === message.id ? { ...item, read } : item))
          .filter((item) => filter === "all" || item.read === (filter === "read")),
      );
    } catch (reason) {
      notifyError("Could not update message", reason instanceof Error ? reason.message : undefined);
    } finally {
      setTogglingId(null);
    }
  }

  async function remove(message: MessageData) {
    setDeletingId(message.id);
    try {
      await apiRequest(`/messages/${message.id}`, { method: "DELETE" });
      notifySuccess("Message deleted", messageTitle(message));
      setMessages((current) => current.filter((item) => item.id !== message.id));
      setSelectedId(null);
      setPagination((current) =>
        current ? { ...current, total: Math.max(0, current.total - 1) } : current,
      );
    } catch (reason) {
      notifyError("Could not delete message", reason instanceof Error ? reason.message : undefined);
    } finally {
      setDeletingId(null);
    }
  }

  async function removeAll() {
    setDeletingAll(true);
    try {
      await apiRequest("/messages", { method: "DELETE" });
      notifySuccess("Inbox cleared", "All messages deleted.");
      setMessages([]);
      setSelectedId(null);
      setPagination({
        page: 1,
        limit: PAGE_SIZE,
        total: 0,
        totalPages: 0,
        hasNext: false,
        hasPrev: false,
      });
    } catch (reason) {
      notifyError("Could not delete messages", reason instanceof Error ? reason.message : undefined);
    } finally {
      setDeletingAll(false);
    }
  }

  return (
    <section className="grid min-w-0 gap-5">
      <PageHeader
        title="Messages Inbox"
        description="Contact form messages from your website visitors."
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Message filter">
          {FILTERS.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={filter === item.id}
              onClick={() => changeFilter(item.id)}
              className={`cursor-pointer rounded-full border px-3.5 py-1 text-xs font-medium transition-colors duration-200 ${
                filter === item.id
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border text-muted-foreground hover:border-primary hover:text-foreground"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {total > 0 ? (
            <p className="text-xs text-muted-foreground">
              {messages.length} of {total} shown{hasMore ? " · scroll for more" : ""}
            </p>
          ) : null}
          <ConfirmButton
            label="Delete all"
            confirmLabel="Delete all"
            ariaLabel="Delete all messages"
            loading={deletingAll}
            disabled={total === 0}
            onConfirm={() => removeAll()}
          />
        </div>
      </div>

      {loading && messages.length === 0 ? <InboxSplitSkeleton /> : null}
      {error && messages.length === 0 ? (
        <ErrorBanner message={error} onRetry={() => void loadPage(1, filter, false)} />
      ) : null}

      {!loading && messages.length === 0 && !error ? (
        <div className="grid place-items-center gap-2 rounded-2xl border border-dashed border-border p-12 text-center">
          <MailOpen className="size-8 text-muted-foreground" aria-hidden="true" />
          <p className="text-sm font-medium">
            {filter === "all" ? "Your inbox is empty." : `No ${filter} messages.`}
          </p>
          <p className="text-xs text-muted-foreground">New contact form messages will show up here.</p>
        </div>
      ) : null}

      {messages.length > 0 ? (
        <div className="grid gap-4 lg:grid-cols-[380px_minmax(0,1fr)]">
          <div
            ref={listRef}
            className="flex max-h-[min(70vh,720px)] flex-col gap-3 overflow-y-auto overscroll-contain pr-1"
          >
            <ul className="flex flex-col gap-2">
              {messages.map((message) => {
                const active = selected?.id === message.id;
                return (
                  <li key={message.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedId(message.id)}
                      aria-current={active ? "true" : undefined}
                      className={`flex w-full min-w-0 cursor-pointer items-start gap-3 rounded-2xl border px-3.5 py-3 text-left transition-colors duration-200 hover:border-primary ${
                        active ? "border-primary bg-primary/5" : "border-border bg-card"
                      }`}
                    >
                      <MessageLogo />
                      <span className="min-w-0 flex-1">
                        <span className="flex items-start justify-between gap-2">
                          <span
                            className={`truncate text-sm leading-5 ${
                              message.read ? "font-semibold text-foreground" : "font-bold text-foreground"
                            }`}
                          >
                            {messageTitle(message)}
                          </span>
                          <span className="shrink-0 pt-0.5 text-[10px] text-muted-foreground">
                            {formatDate(message.createdAt)}
                          </span>
                        </span>
                        <span className="mt-0.5 block truncate text-[11px] font-medium text-primary/90">
                          {messageFrom(message)}
                        </span>
                        <span className="mt-1 line-clamp-2 text-xs leading-5 text-muted-foreground">
                          {messagePreview(message)}
                        </span>
                        {!message.read ? (
                          <span className="mt-1.5 inline-flex items-center gap-1 text-[10px] font-semibold text-primary">
                            <span className="size-1.5 rounded-full bg-primary" aria-hidden="true" />
                            Unread
                          </span>
                        ) : null}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
            <div ref={sentinelRef} className="h-6" aria-hidden="true" />
            {loadingMore ? (
              <p className="flex items-center justify-center gap-1.5 pb-2 text-xs text-muted-foreground">
                <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
                Loading more
              </p>
            ) : hasMore ? (
              <p className="pb-2 text-center text-[11px] text-muted-foreground">Scroll to load more</p>
            ) : messages.length > PAGE_SIZE ? (
              <p className="pb-2 text-center text-[11px] text-muted-foreground">All messages loaded</p>
            ) : null}
          </div>

          {selected ? (
            <article className="flex min-w-0 flex-col gap-5 rounded-2xl border border-border bg-card p-5 sm:p-6">
              <header className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-4">
                <div className="flex min-w-0 items-start gap-3.5">
                  <MessageLogo size="md" />
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-primary">
                      {selected.read ? "Read message" : "Unread message"}
                    </p>
                    <h2 className="mt-1 break-words text-xl font-bold tracking-tight">
                      {messageTitle(selected)}
                    </h2>
                    <p className="mt-1.5 text-sm text-muted-foreground">
                      From <span className="font-medium text-foreground">{selected.name}</span>
                    </p>
                    <p className="mt-1 text-sm">
                      <a
                        href={`mailto:${selected.email}`}
                        className="cursor-pointer break-all text-primary underline-offset-4 hover:underline"
                      >
                        {selected.email}
                      </a>
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">{formatDate(selected.createdAt)}</p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    loading={togglingId === selected.id}
                    disabled={deletingId === selected.id || deletingAll}
                    onClick={() => void setRead(selected, !selected.read)}
                  >
                    {togglingId !== selected.id ? (
                      selected.read ? (
                        <Mail className="size-3.5" aria-hidden="true" />
                      ) : (
                        <MailOpen className="size-3.5" aria-hidden="true" />
                      )
                    ) : null}
                    {selected.read ? "Mark unread" : "Mark read"}
                  </Button>
                  <ConfirmButton
                    label="Delete"
                    ariaLabel={`Delete message from ${selected.name}`}
                    loading={deletingId === selected.id}
                    disabled={togglingId === selected.id || deletingAll}
                    onConfirm={() => remove(selected)}
                  />
                </div>
              </header>
              <div>
                <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                  Description
                </p>
                <p className="whitespace-pre-wrap break-words text-sm leading-7 text-foreground">
                  {selected.message}
                </p>
              </div>
            </article>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}

function InboxSplitSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading messages"
      className="grid gap-4 lg:grid-cols-[380px_minmax(0,1fr)]"
    >
      <ul className="flex flex-col gap-2">
        {Array.from({ length: 5 }).map((_, index) => (
          <li
            key={index}
            className="flex items-start gap-3 rounded-2xl border border-border bg-card px-3.5 py-3"
          >
            <Skeleton className="size-10 shrink-0 rounded-[12px]" />
            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="flex items-baseline justify-between gap-2">
                <Skeleton className="h-4 w-28" />
                <Skeleton className="h-3 w-20" />
              </div>
              <Skeleton className="h-3 w-24" />
              <Skeleton className="h-3.5 w-full" />
            </div>
          </li>
        ))}
      </ul>
      <article className="flex min-w-0 flex-col gap-4 rounded-2xl border border-border bg-card p-5 sm:p-6">
        <header className="flex items-start gap-3 border-b border-border pb-4">
          <Skeleton className="size-12 shrink-0 rounded-[12px]" />
          <div className="space-y-2">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-6 w-48" />
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-3 w-28" />
          </div>
        </header>
        <div className="space-y-2.5">
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-11/12" />
          <Skeleton className="h-4 w-4/5" />
          <Skeleton className="h-4 w-3/5" />
        </div>
      </article>
    </div>
  );
}
