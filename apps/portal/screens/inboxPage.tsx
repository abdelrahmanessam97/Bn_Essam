"use client";

import { ChevronLeft, ChevronRight, Mail, MailOpen } from "lucide-react";
import { useState } from "react";
import { ConfirmButton } from "@/components/shared/confirmButton";
import { ErrorBanner, PageHeader } from "@/components/shared/pageHeader";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { apiRequest } from "@/lib/api";
import { notifyError, notifySuccess } from "@/lib/toast";
import { useRemote } from "@/lib/useRemote";
import type { MessageData, Pagination } from "@/types/api";

type Filter = "all" | "unread" | "read";

const FILTERS: { id: Filter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "unread", label: "Unread" },
  { id: "read", label: "Read" },
];

const dateFormat = new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short" });

function formatDate(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : dateFormat.format(date);
}

export function InboxPage() {
  const [filter, setFilter] = useState<Filter>("all");
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const readQuery = filter === "all" ? "" : `&read=${filter === "read"}`;
  const { data, loading, error, reload } = useRemote<{
    success: true;
    data: MessageData[];
    pagination: Pagination;
  }>(`/messages?page=${page}&limit=20${readQuery}`);
  const messages = data?.data ?? [];
  const selected = messages.find((item) => item.id === selectedId) ?? messages[0] ?? null;

  function changeFilter(next: Filter) {
    setFilter(next);
    setPage(1);
    setSelectedId(null);
  }

  async function setRead(message: MessageData, read: boolean) {
    setTogglingId(message.id);
    try {
      await apiRequest(`/messages/${message.id}/read`, { method: "PATCH", body: { read } });
      notifySuccess(read ? "Marked as read" : "Marked as unread", message.subject);
      reload();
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
      notifySuccess("Message deleted", message.subject);
      setSelectedId(null);
      reload();
    } catch (reason) {
      notifyError("Could not delete message", reason instanceof Error ? reason.message : undefined);
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <section className="grid min-w-0 gap-5">
      <PageHeader title="Messages Inbox" description="Contact form messages from your website visitors." />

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

      {loading && !data ? <InboxSplitSkeleton /> : null}
      {error && !data ? <ErrorBanner message={error} onRetry={reload} /> : null}

      {data && messages.length === 0 ? (
        <div className="grid place-items-center gap-2 rounded-2xl border border-dashed border-border p-12 text-center">
          <MailOpen className="size-8 text-muted-foreground" aria-hidden="true" />
          <p className="text-sm font-medium">
            {filter === "all" ? "Your inbox is empty." : `No ${filter} messages.`}
          </p>
          <p className="text-xs text-muted-foreground">New contact form messages will show up here.</p>
        </div>
      ) : null}

      {data && messages.length > 0 ? (
        <div className="grid gap-4 lg:grid-cols-[360px_minmax(0,1fr)]">
          <div className="flex flex-col gap-3">
            <ul className="flex flex-col gap-2">
              {messages.map((message) => {
                const active = selected?.id === message.id;
                return (
                  <li key={message.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedId(message.id)}
                      aria-current={active ? "true" : undefined}
                      className={`flex w-full min-w-0 cursor-pointer items-start gap-3 rounded-xl border px-3.5 py-3 text-left transition-colors duration-200 hover:border-primary ${
                        active ? "border-primary bg-primary/5" : "border-border bg-card"
                      }`}
                    >
                      <span
                        className={`mt-1.5 size-2 shrink-0 rounded-full ${
                          message.read ? "bg-transparent" : "bg-primary"
                        }`}
                        aria-label={message.read ? "Read" : "Unread"}
                      />
                      <span className="min-w-0 flex-1">
                        <span className="flex items-baseline justify-between gap-2">
                          <span className={`truncate text-sm ${message.read ? "font-medium" : "font-bold"}`}>
                            {message.name}
                          </span>
                          <span className="shrink-0 text-[10px] text-muted-foreground">
                            {formatDate(message.createdAt)}
                          </span>
                        </span>
                        <span className="block truncate text-xs">{message.subject}</span>
                        <span className="block truncate text-[11px] text-muted-foreground">{message.message}</span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
            {data.pagination.totalPages > 1 ? (
              <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={!data.pagination.hasPrev || loading}
                  onClick={() => setPage((value) => value - 1)}
                >
                  <ChevronLeft className="size-3.5" aria-hidden="true" />
                  Prev
                </Button>
                <span>
                  Page {data.pagination.page} of {data.pagination.totalPages}
                </span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={!data.pagination.hasNext || loading}
                  onClick={() => setPage((value) => value + 1)}
                >
                  Next
                  <ChevronRight className="size-3.5" aria-hidden="true" />
                </Button>
              </div>
            ) : null}
          </div>

          {selected ? (
            <article className="flex min-w-0 flex-col gap-4 rounded-2xl border border-border bg-card p-5 sm:p-6">
              <header className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-4">
                <div className="min-w-0">
                  <h2 className="break-words text-lg font-bold">{selected.subject}</h2>
                  <p className="mt-1 text-sm">
                    <span className="font-medium">{selected.name}</span>{" "}
                    <a
                      href={`mailto:${selected.email}`}
                      className="cursor-pointer break-all text-primary underline-offset-4 hover:underline"
                    >
                      {selected.email}
                    </a>
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">{formatDate(selected.createdAt)}</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    loading={togglingId === selected.id}
                    disabled={deletingId === selected.id}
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
                    disabled={togglingId === selected.id}
                    onConfirm={() => remove(selected)}
                  />
                </div>
              </header>
              <p className="whitespace-pre-wrap break-words text-sm leading-6">{selected.message}</p>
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
      className="grid gap-4 lg:grid-cols-[360px_minmax(0,1fr)]"
    >
      <ul className="flex flex-col gap-2">
        {Array.from({ length: 5 }).map((_, index) => (
          <li
            key={index}
            className="flex items-start gap-3 rounded-xl border border-border bg-card px-3.5 py-3"
          >
            <Skeleton className="mt-1.5 size-2 shrink-0 rounded-full" />
            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="flex items-baseline justify-between gap-2">
                <Skeleton className="h-4 w-28" />
                <Skeleton className="h-3 w-20" />
              </div>
              <Skeleton className="h-3.5 w-44" />
              <Skeleton className="h-3 w-full" />
            </div>
          </li>
        ))}
      </ul>

      <article className="flex min-w-0 flex-col gap-4 rounded-2xl border border-border bg-card p-5 sm:p-6">
        <header className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-4">
          <div className="min-w-0 space-y-2">
            <Skeleton className="h-6 w-56 max-w-full" />
            <Skeleton className="h-4 w-48 max-w-full" />
            <Skeleton className="h-3 w-32" />
          </div>
          <div className="flex items-center gap-2">
            <Skeleton className="h-8 w-28 rounded-lg" />
            <Skeleton className="h-8 w-20 rounded-lg" />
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
