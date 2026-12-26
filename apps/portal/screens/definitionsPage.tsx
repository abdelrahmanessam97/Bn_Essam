"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Plus, Search } from "lucide-react";
import { useMemo, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { ConfirmButton } from "@/components/shared/confirmButton";
import { FieldMessage } from "@/components/shared/fieldMessage";
import {
  ErrorBanner,
  PageHeader,
  SaveDirtyButton,
} from "@/components/shared/pageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { apiRequest, applyFieldErrors } from "@/lib/api";
import { definitionSchema, type DefinitionValues } from "@/lib/schemas";
import { notifyError, notifySuccess } from "@/lib/toast";
import { useRemote } from "@/lib/useRemote";
import type { DefinitionData } from "@/types/api";

export function DefinitionsPage() {
  const { data, loading, error, reload } = useRemote<{
    success: true;
    data: DefinitionData[];
  }>("/definitions?page=1&limit=100");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [category, setCategory] = useState("All");
  const [search, setSearch] = useState("");
  const [deleting, setDeleting] = useState(false);
  const isInitialLoading = loading && !data;
  const items = useMemo(() => data?.data ?? [], [data]);
  const categories = useMemo(
    () => ["All", ...Array.from(new Set(items.map((item) => item.category)))],
    [items],
  );
  const text = search.trim().toLowerCase();
  const filtered = items.filter(
    (item) =>
      (category === "All" || item.category === category) &&
      (!text ||
        item.label.toLowerCase().includes(text) ||
        item.key.toLowerCase().includes(text)),
  );
  const creating = selectedId === "new";
  const selected = creating
    ? null
    : (items.find((item) => item.id === selectedId) ?? null);

  async function remove(item: DefinitionData) {
    setDeleting(true);
    try {
      await apiRequest(`/definitions/${item.id}`, { method: "DELETE" });
      notifySuccess("Definition deleted", item.label);
      setSelectedId(null);
      reload();
    } catch (reason) {
      notifyError(
        "Could not delete definition",
        reason instanceof Error ? reason.message : undefined,
      );
    } finally {
      setDeleting(false);
    }
  }

  return (
    <section
      aria-busy={isInitialLoading || undefined}
      className="grid min-w-0 gap-5"
    >
      <PageHeader
        title="Definitions Registry"
        description="Reusable animation, color, and media tokens."
        actions={
          <Button
            type="button"
            disabled={isInitialLoading}
            onClick={() => setSelectedId("new")}
          >
            <Plus className="size-4" aria-hidden="true" />
            Add definition
          </Button>
        }
      />

      {error && !data ? <ErrorBanner message={error} onRetry={reload} /> : null}

      {!error || data ? (
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_380px]">
          <div className="flex min-w-0 flex-col gap-3">
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                aria-label="Search definitions"
                placeholder="Search by label or key…"
                className="ps-9"
                disabled={isInitialLoading}
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>

            <div className="flex flex-wrap gap-1.5">
              {isInitialLoading ? (
                <>
                  <span className="rounded-full border border-primary bg-primary px-3 py-1 text-xs font-medium text-primary-foreground">
                    All
                  </span>
                  {Array.from({ length: 3 }).map((_, index) => (
                    <Skeleton
                      key={index}
                      className="h-6 w-20 rounded-full"
                    />
                  ))}
                </>
              ) : (
                categories.map((name) => (
                  <button
                    key={name}
                    type="button"
                    aria-pressed={category === name}
                    onClick={() => setCategory(name)}
                    className={`cursor-pointer rounded-full border px-3 py-1 text-xs font-medium transition-colors duration-200 ${
                      category === name
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border text-muted-foreground hover:border-primary hover:text-foreground"
                    }`}
                  >
                    {name}
                  </button>
                ))
              )}
            </div>

            {isInitialLoading ? (
              <ul
                role="status"
                aria-label="Loading definitions"
                className="flex flex-col gap-2"
              >
                {Array.from({ length: 6 }).map((_, index) => (
                  <li
                    key={index}
                    className="flex items-center justify-between gap-3 rounded-xl border border-border bg-card px-3.5 py-2.5"
                  >
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <Skeleton className="h-4 w-36" />
                      <Skeleton className="h-3 w-44" />
                    </div>
                    <Skeleton className="h-5 w-16 shrink-0 rounded-full" />
                  </li>
                ))}
              </ul>
            ) : filtered.length === 0 ? (
              <p className="rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
                {items.length === 0
                  ? "No definitions yet. Add your first token."
                  : "No definitions match your filters."}
              </p>
            ) : (
              <ul className="flex flex-col gap-2">
                {filtered.map((item) => {
                  const active = selected?.id === item.id;
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => setSelectedId(item.id)}
                        aria-current={active ? "true" : undefined}
                        className={`flex w-full min-w-0 cursor-pointer items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left transition-colors duration-200 hover:border-primary ${
                          active
                            ? "border-primary bg-primary/5"
                            : "border-border bg-card"
                        } ${item.active ? "" : "opacity-60"}`}
                      >
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-semibold">
                            {item.label}
                          </span>
                          <span className="block truncate font-mono text-[11px] text-muted-foreground">
                            {item.key}
                          </span>
                          {item.meta ? (
                            <span className="block truncate text-[11px] text-muted-foreground">
                              {item.meta}
                            </span>
                          ) : null}
                        </span>
                        <span className="shrink-0 rounded-full border border-border px-2 py-0.5 text-[10px] text-muted-foreground">
                          {item.category}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {isInitialLoading ? (
            <DefinitionFormSkeleton />
          ) : creating || selected ? (
            <DefinitionForm
              key={creating ? "new" : selected?.id}
              definition={selected}
              deleting={deleting}
              onDelete={selected ? () => remove(selected) : undefined}
              onSaved={(saved) => {
                setSelectedId(saved.id);
                reload();
              }}
            />
          ) : (
            <p className="h-fit rounded-2xl border border-dashed border-border p-6 text-sm text-muted-foreground">
              Select a definition to edit it, or add a new one.
            </p>
          )}
        </div>
      ) : null}
    </section>
  );
}

function DefinitionFormSkeleton() {
  const fields = ["Category", "Key", "Label", "Details", "Value (optional)"];
  return (
    <div
      role="status"
      aria-label="Loading definition editor"
      className="flex h-fit flex-col gap-4 rounded-2xl border border-border bg-card p-5"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-base font-semibold">Definition details</span>
        <Skeleton className="h-8 w-16 rounded-lg" />
      </div>
      {fields.map((label) => (
        <div key={label} className="flex flex-col gap-1.5">
          <span className="text-xs font-medium text-muted-foreground">
            {label}
          </span>
          <Skeleton className="h-9 w-full rounded-lg" />
        </div>
      ))}
      <div className="flex items-center justify-between gap-3 text-sm">
        <span>Active</span>
        <Skeleton className="h-5 w-9 rounded-full" />
      </div>
      <Skeleton className="h-10 w-full rounded-lg" />
    </div>
  );
}

function DefinitionForm({
  definition,
  deleting,
  onDelete,
  onSaved,
}: {
  definition: DefinitionData | null;
  deleting: boolean;
  onDelete?: () => void | Promise<void>;
  onSaved: (definition: DefinitionData) => void;
}) {
  const [formError, setFormError] = useState<string | null>(null);
  const form = useForm<DefinitionValues>({
    resolver: zodResolver(definitionSchema),
    defaultValues: {
      category: definition?.category ?? "",
      key: definition?.key ?? "",
      label: definition?.label ?? "",
      meta: definition?.meta ?? "",
      value: definition?.value ?? "",
      active: definition?.active ?? true,
    },
  });
  const errors = form.formState.errors;

  async function onSubmit(values: DefinitionValues) {
    setFormError(null);
    const body = { ...values, value: values.value || null };
    try {
      const result = definition
        ? await apiRequest<{ success: true; data: DefinitionData }>(
            `/definitions/${definition.id}`,
            {
              method: "PATCH",
              body,
            },
          )
        : await apiRequest<{ success: true; data: DefinitionData }>(
            "/definitions",
            { method: "POST", body },
          );
      form.reset(values);
      notifySuccess(
        definition ? "Definition updated" : "Definition added",
        values.label,
      );
      onSaved(result.data);
    } catch (reason) {
      const message = applyFieldErrors(reason, (field, issue) => {
        if (field in values)
          form.setError(field as keyof DefinitionValues, issue);
      });
      setFormError(message);
      if (message) notifyError("Could not save definition", message);
    }
  }

  return (
    <form
      onSubmit={form.handleSubmit(onSubmit)}
      noValidate
      className="flex h-fit flex-col gap-4 rounded-2xl border border-border bg-card p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-semibold">
          {definition ? "Edit definition" : "New definition"}
        </h2>
        {onDelete ? (
          <ConfirmButton
            label="Delete"
            loading={deleting}
            ariaLabel={`Delete ${definition?.label}`}
            onConfirm={onDelete}
          />
        ) : null}
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="def-category">Category</Label>
        <Input
          id="def-category"
          aria-invalid={Boolean(errors.category)}
          {...form.register("category")}
        />
        <FieldMessage message={errors.category?.message} />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="def-key">Key</Label>
        <Input
          id="def-key"
          placeholder="color.brand-accent"
          aria-invalid={Boolean(errors.key)}
          {...form.register("key")}
        />
        <FieldMessage message={errors.key?.message} />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="def-label">Label</Label>
        <Input
          id="def-label"
          aria-invalid={Boolean(errors.label)}
          {...form.register("label")}
        />
        <FieldMessage message={errors.label?.message} />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="def-meta">Details</Label>
        <Input id="def-meta" {...form.register("meta")} />
        <FieldMessage message={errors.meta?.message} />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="def-value">Value (optional)</Label>
        <Input
          id="def-value"
          placeholder="#FE6601"
          {...form.register("value")}
        />
      </div>
      <Controller
        control={form.control}
        name="active"
        render={({ field }) => (
          <label className="flex cursor-pointer items-center justify-between gap-3 text-sm">
            <span>Active</span>
            <Switch
              checked={field.value}
              onCheckedChange={(checked) => field.onChange(checked === true)}
            />
          </label>
        )}
      />

      {formError ? <FieldMessage message={formError} /> : null}

      {definition ? (
        <SaveDirtyButton
          type="submit"
          dirty={form.formState.isDirty}
          saving={form.formState.isSubmitting}
          label="Save changes"
        />
      ) : (
        <Button type="submit" size="lg" loading={form.formState.isSubmitting}>
          {!form.formState.isSubmitting ? (
            <Plus className="size-4" aria-hidden="true" />
          ) : null}
          {form.formState.isSubmitting ? "Adding…" : "Add definition"}
        </Button>
      )}
    </form>
  );
}
