"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  ImageIcon,
  Plus,
  X,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { ConfirmButton } from "@/components/shared/confirmButton";
import { FieldMessage } from "@/components/shared/fieldMessage";
import { ErrorBanner, SaveDirtyButton } from "@/components/shared/pageHeader";
import { RemoteImage } from "@/components/shared/RemoteImage";
import { UploadButton } from "@/components/shared/uploadButton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { apiRequest, applyFieldErrors } from "@/lib/api";
import { projectSchema, type ProjectValues } from "@/lib/schemas";
import { notifyError, notifySuccess } from "@/lib/toast";
import { useRemote } from "@/lib/useRemote";
import type { ProjectData, ProjectPhoto } from "@/types/api";

interface ProjectsResponse {
  success: true;
  data: ProjectData[];
}

function toValues(project: ProjectData | null): ProjectValues {
  return {
    titleEn: project?.title.en ?? "",
    titleAr: project?.title.ar ?? "",
    categoryEn: project?.category.en ?? "",
    categoryAr: project?.category.ar ?? "",
    descriptionEn: project?.description.en ?? "",
    descriptionAr: project?.description.ar ?? "",
    scope: project?.scope ?? "Web App / Next.js",
    liveUrl: project?.liveUrl ?? "",
    repoUrl: project?.repoUrl ?? "",
    coverUrl: project?.coverUrl ?? "",
    stack: (project?.stack ?? []).join(", "),
    highlights: (project?.highlights ?? []).join("\n"),
    visible: project?.visible ?? true,
    showImage: project?.showImage ?? true,
  };
}

function splitList(value: string, separator: RegExp): string[] {
  return value
    .split(separator)
    .map((item) => item.trim())
    .filter(Boolean);
}

function ProjectsLayoutSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      className="grid min-w-0 gap-4 lg:grid-cols-[minmax(16rem,20rem)_minmax(0,1fr)]"
    >
      <span className="sr-only">Loading projects…</span>
      <div className="flex flex-col gap-3">
        <Skeleton className="h-9 w-full rounded-lg" />
        <div className="flex flex-col gap-2">
          {Array.from({ length: 5 }).map((_, index) => (
            <div
              key={index}
              className="rounded-xl border border-border bg-card p-2.5"
            >
              <div className="flex items-center gap-3">
                <Skeleton className="h-11 w-16 shrink-0 rounded-md" />
                <div className="flex-1 space-y-1.5">
                  <Skeleton className="h-3 w-8" />
                  <Skeleton className="h-4 w-32" />
                </div>
              </div>
              <div className="mt-2 flex justify-end gap-1">
                <Skeleton className="size-7 rounded-md" />
                <Skeleton className="size-7 rounded-md" />
                <Skeleton className="size-7 rounded-md" />
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-5 sm:p-6">
        <div className="flex items-center justify-between">
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-8 w-28 rounded-lg" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="space-y-1.5">
              <Skeleton className="h-3.5 w-28" />
              <Skeleton className="h-9 w-full rounded-lg" />
            </div>
          ))}
          <div className="space-y-1.5">
            <Skeleton className="h-3.5 w-32" />
            <Skeleton className="h-24 w-full rounded-lg" />
          </div>
          <div className="space-y-1.5">
            <Skeleton className="h-3.5 w-32" />
            <Skeleton className="h-24 w-full rounded-lg" />
          </div>
        </div>
        <Skeleton className="h-28 w-full rounded-xl" />
        <Skeleton className="h-24 w-full rounded-xl" />
      </div>
    </div>
  );
}

export function ProjectsManager() {
  const { data, loading, error, reload } = useRemote<ProjectsResponse>(
    "/projects?page=1&limit=100",
  );
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [pendingAction, setPendingAction] = useState<{
    id: string;
    kind: "up" | "down" | "delete";
  } | null>(null);
  const [visibleDraft, setVisibleDraft] = useState<Record<string, boolean>>({});
  const [savingVisible, setSavingVisible] = useState(false);
  const projects = data?.data ?? [];
  const creating = selectedId === "new";
  const selected = creating
    ? null
    : (projects.find((item) => item.id === selectedId) ?? projects[0] ?? null);

  async function move(project: ProjectData, direction: -1 | 1) {
    const index = projects.findIndex((item) => item.id === project.id);
    const target = index + direction;
    if (target < 0 || target >= projects.length) return;
    const ids = projects.map((item) => item.id);
    [ids[index], ids[target]] = [ids[target], ids[index]];
    setPendingAction({ id: project.id, kind: direction < 0 ? "up" : "down" });
    try {
      await apiRequest("/projects/reorder", {
        method: "PUT",
        body: { projectIds: ids },
      });
      notifySuccess(
        "Order saved",
        `${project.title.en} moved ${direction < 0 ? "up" : "down"}.`,
      );
      reload();
    } catch (reason) {
      notifyError(
        "Could not reorder",
        reason instanceof Error ? reason.message : undefined,
      );
    } finally {
      setPendingAction(null);
    }
  }

  function shownVisible(project: ProjectData) {
    return visibleDraft[project.id] ?? project.visible;
  }

  const visibleDirty = useMemo(
    () => projects.some((project) => shownVisible(project) !== project.visible),
    [projects, visibleDraft],
  );

  function toggleVisible(project: ProjectData) {
    setVisibleDraft((current) => ({
      ...current,
      [project.id]: !shownVisible(project),
    }));
  }

  async function saveVisible() {
    if (!visibleDirty || savingVisible) return;
    setSavingVisible(true);
    try {
      for (const project of projects) {
        const nextVisible = shownVisible(project);
        if (nextVisible === project.visible) continue;
        await apiRequest(`/projects/${project.id}`, {
          method: "PATCH",
          body: { visible: nextVisible },
        });
      }
      setVisibleDraft({});
      notifySuccess("Project visibility saved");
      reload();
    } catch (reason) {
      notifyError(
        "Could not save project visibility",
        reason instanceof Error ? reason.message : undefined,
      );
    } finally {
      setSavingVisible(false);
    }
  }

  async function remove(project: ProjectData) {
    setPendingAction({ id: project.id, kind: "delete" });
    try {
      await apiRequest(`/projects/${project.id}`, { method: "DELETE" });
      notifySuccess("Project deleted", project.title.en);
      setSelectedId(null);
      reload();
    } catch (reason) {
      notifyError(
        "Could not delete project",
        reason instanceof Error ? reason.message : undefined,
      );
    } finally {
      setPendingAction(null);
    }
  }

  if (loading && !data) return <ProjectsLayoutSkeleton />;
  if (error && !data) return <ErrorBanner message={error} onRetry={reload} />;

  return (
    <div className="grid min-w-0 gap-4 lg:grid-cols-[minmax(16rem,20rem)_minmax(0,1fr)]">
      <div className="flex flex-col gap-3">
        <div className="flex justify-end">
          <SaveDirtyButton
            dirty={visibleDirty}
            saving={savingVisible}
            label="Save visibility"
            onClick={() => void saveVisible()}
          />
        </div>
        <Button
          type="button"
          onClick={() => setSelectedId("new")}
          variant={creating ? "default" : "outline"}
        >
          <Plus className="size-4" aria-hidden="true" />
          New project
        </Button>
        {projects.length === 0 ? (
          <p className="rounded-xl border border-dashed border-border p-4 text-sm text-muted-foreground">
            No projects yet. Create your first case study.
          </p>
        ) : null}
        <ul className="flex flex-col gap-2">
          {projects.map((project, index) => {
            const active = !creating && selected?.id === project.id;
            return (
              <li
                key={project.id}
                className={`rounded-xl border p-2.5 transition-colors duration-200 ${
                  active
                    ? "border-primary bg-primary/5"
                    : "border-border bg-card"
                } ${shownVisible(project) ? "" : "opacity-70"}`}
              >
                <button
                  type="button"
                  onClick={() => setSelectedId(project.id)}
                  className="flex w-full min-w-0 cursor-pointer items-center gap-3 text-left"
                  aria-current={active ? "true" : undefined}
                >
                  {project.coverUrl ? (
                    <RemoteImage
                      src={project.coverUrl}
                      alt=""
                      className="h-11 w-16 shrink-0 rounded-md border border-border object-cover"
                    />
                  ) : (
                    <span className="grid h-11 w-16 shrink-0 place-items-center rounded-md border border-border bg-muted text-muted-foreground">
                      <ImageIcon className="size-4" aria-hidden="true" />
                    </span>
                  )}
                  <span className="min-w-0">
                    <span className="block font-mono text-[10px] text-primary">
                      {project.idx}
                    </span>
                    <span className="block truncate text-sm font-semibold">
                      {project.title.en}
                    </span>
                  </span>
                </button>
                <div className="mt-2 flex items-center justify-end gap-1">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Move ${project.title.en} up`}
                    loading={
                      pendingAction?.id === project.id &&
                      pendingAction.kind === "up"
                    }
                    disabled={index === 0 || pendingAction !== null}
                    onClick={() => void move(project, -1)}
                  >
                    {!(
                      pendingAction?.id === project.id &&
                      pendingAction.kind === "up"
                    ) ? (
                      <ArrowUp className="size-3.5" aria-hidden="true" />
                    ) : null}
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Move ${project.title.en} down`}
                    loading={
                      pendingAction?.id === project.id &&
                      pendingAction.kind === "down"
                    }
                    disabled={
                      index === projects.length - 1 || pendingAction !== null
                    }
                    onClick={() => void move(project, 1)}
                  >
                    {!(
                      pendingAction?.id === project.id &&
                      pendingAction.kind === "down"
                    ) ? (
                      <ArrowDown className="size-3.5" aria-hidden="true" />
                    ) : null}
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label={
                      shownVisible(project)
                        ? `Hide ${project.title.en}`
                        : `Show ${project.title.en}`
                    }
                    disabled={pendingAction !== null || savingVisible}
                    onClick={() => toggleVisible(project)}
                  >
                    {shownVisible(project) ? (
                      <Eye className="size-3.5" aria-hidden="true" />
                    ) : (
                      <EyeOff className="size-3.5" aria-hidden="true" />
                    )}
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      </div>

      <ProjectForm
        key={
          creating
            ? "new"
            : `${selected?.id ?? "empty"}-${selected?.visible}-${selected?.showImage}`
        }
        project={creating ? null : selected}
        visibleDraft={
          creating || !selected ? undefined : shownVisible(selected)
        }
        onVisibleDraft={(visible) => {
          if (!selected) return;
          setVisibleDraft((current) => ({ ...current, [selected.id]: visible }));
        }}
        onSaved={(saved) => {
          setSelectedId(saved.id);
          setVisibleDraft((current) => {
            const next = { ...current };
            delete next[saved.id];
            return next;
          });
          reload();
        }}
        onDelete={selected && !creating ? () => remove(selected) : undefined}
        deleting={
          pendingAction !== null &&
          pendingAction.id === selected?.id &&
          pendingAction.kind === "delete"
        }
        actionBusy={pendingAction !== null && pendingAction.kind !== "delete"}
      />
    </div>
  );
}

function ProjectForm({
  project,
  visibleDraft,
  onVisibleDraft,
  onSaved,
  onDelete,
  deleting,
  actionBusy = false,
}: {
  project: ProjectData | null;
  visibleDraft?: boolean;
  onVisibleDraft?: (visible: boolean) => void;
  onSaved: (project: ProjectData) => void;
  onDelete?: () => void | Promise<void>;
  deleting: boolean;
  actionBusy?: boolean;
}) {
  const [baselinePhotos, setBaselinePhotos] = useState<ProjectPhoto[]>(
    project?.photos ?? [],
  );
  const [photos, setPhotos] = useState<ProjectPhoto[]>(project?.photos ?? []);
  const [formError, setFormError] = useState<string | null>(null);
  const form = useForm<ProjectValues>({
    resolver: zodResolver(projectSchema),
    defaultValues: toValues(project),
  });
  const errors = form.formState.errors;
  const coverUrl = useWatch({ control: form.control, name: "coverUrl" });
  const photosDirty =
    JSON.stringify(photos) !== JSON.stringify(baselinePhotos);
  const isDirty = form.formState.isDirty || photosDirty;

  useEffect(() => {
    if (!project || visibleDraft === undefined) return;
    if (form.getValues("visible") === visibleDraft) return;
    form.setValue("visible", visibleDraft, {
      shouldDirty: visibleDraft !== project.visible,
    });
  }, [form, project, visibleDraft]);

  async function autoPatchMedia(patch: {
    coverUrl?: string;
    photos?: ProjectPhoto[];
  }) {
    if (!project) return;
    try {
      const result = await apiRequest<{ success: true; data: ProjectData }>(
        `/projects/${project.id}`,
        {
          method: "PATCH",
          body: patch,
        },
      );
      if (patch.photos) setBaselinePhotos(patch.photos);
      if (patch.coverUrl !== undefined) {
        form.reset(
          { ...form.getValues(), coverUrl: patch.coverUrl },
          { keepDirty: false },
        );
      }
      onSaved(result.data);
    } catch {
      // User can still submit manually if background patch fails
    }
  }

  async function onSubmit(values: ProjectValues) {
    setFormError(null);
    const trimmedScope = values.scope.trim();
    const body: Record<string, unknown> = {
      title: { en: values.titleEn, ar: values.titleAr },
      category: { en: values.categoryEn, ar: values.categoryAr },
      description: { en: values.descriptionEn, ar: values.descriptionAr },
      liveUrl: values.liveUrl || null,
      repoUrl: values.repoUrl || null,
      coverUrl: values.coverUrl || null,
      stack: splitList(values.stack, /,/),
      highlights: splitList(values.highlights, /\n/),
      visible: values.visible,
      showImage: values.showImage,
      photos,
    };
    if (trimmedScope) {
      body.scope = trimmedScope;
    }

    try {
      const result = project
        ? await apiRequest<{ success: true; data: ProjectData }>(
            `/projects/${project.id}`,
            {
              method: "PATCH",
              body,
            },
          )
        : await apiRequest<{ success: true; data: ProjectData }>("/projects", {
            method: "POST",
            body,
          });
      setBaselinePhotos(photos);
      form.reset(values);
      notifySuccess(
        project ? "Project updated" : "Project created",
        values.titleEn,
      );
      onSaved(result.data);
    } catch (reason) {
      const message = applyFieldErrors(reason, (field, issue) => {
        const map: Record<string, keyof ProjectValues> = {
          "title.en": "titleEn",
          "title.ar": "titleAr",
          liveUrl: "liveUrl",
          repoUrl: "repoUrl",
          coverUrl: "coverUrl",
          scope: "scope",
        };
        const target = map[field];
        if (target) form.setError(target, issue);
      });
      setFormError(message);
      if (message) notifyError("Could not save project", message);
    }
  }

  return (
    <form
      onSubmit={form.handleSubmit(onSubmit)}
      noValidate
      className="flex min-w-0 flex-col gap-4 rounded-2xl border border-border bg-card p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-semibold">
          {project
            ? `Edit ${project.idx} · ${project.title.en}`
            : "New project"}
        </h2>
        {onDelete ? (
          <ConfirmButton
            label="Delete project"
            loading={deleting}
            disabled={actionBusy}
            ariaLabel={`Delete ${project?.title.en ?? "project"}`}
            onConfirm={onDelete}
          />
        ) : null}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          label="Title (English)"
          id="titleEn"
          error={errors.titleEn?.message}
        >
          <Input
            id="titleEn"
            aria-invalid={Boolean(errors.titleEn)}
            {...form.register("titleEn")}
          />
        </Field>
        <Field
          label="Title (Arabic)"
          id="titleAr"
          error={errors.titleAr?.message}
        >
          <Input id="titleAr" dir="rtl" {...form.register("titleAr")} />
        </Field>
        <Field
          label="Category (English)"
          id="categoryEn"
          error={errors.categoryEn?.message}
        >
          <Input id="categoryEn" {...form.register("categoryEn")} />
        </Field>
        <Field
          label="Category (Arabic)"
          id="categoryAr"
          error={errors.categoryAr?.message}
        >
          <Input id="categoryAr" dir="rtl" {...form.register("categoryAr")} />
        </Field>
        <Field
          label="Description (English)"
          id="descriptionEn"
          error={errors.descriptionEn?.message}
        >
          <Textarea
            id="descriptionEn"
            rows={4}
            {...form.register("descriptionEn")}
          />
        </Field>
        <Field
          label="Description (Arabic)"
          id="descriptionAr"
          error={errors.descriptionAr?.message}
        >
          <Textarea
            id="descriptionAr"
            dir="rtl"
            rows={4}
            {...form.register("descriptionAr")}
          />
        </Field>
        <Field label="Scope" id="scope" error={errors.scope?.message}>
          <Input id="scope" {...form.register("scope")} />
        </Field>
        <Field
          label="Tech stack (comma separated)"
          id="stack"
          error={errors.stack?.message}
        >
          <Input
            id="stack"
            placeholder="Next.js, TypeScript, Tailwind"
            {...form.register("stack")}
          />
        </Field>
        <Field label="Live URL" id="liveUrl" error={errors.liveUrl?.message}>
          <Input
            id="liveUrl"
            type="url"
            aria-invalid={Boolean(errors.liveUrl)}
            {...form.register("liveUrl")}
          />
        </Field>
        <Field
          label="Repository URL"
          id="repoUrl"
          error={errors.repoUrl?.message}
        >
          <Input
            id="repoUrl"
            type="url"
            aria-invalid={Boolean(errors.repoUrl)}
            {...form.register("repoUrl")}
          />
        </Field>
      </div>

      <Field
        label="Highlights (one per line)"
        id="highlights"
        error={errors.highlights?.message}
      >
        <Textarea id="highlights" rows={4} {...form.register("highlights")} />
      </Field>

      <div className="space-y-3 rounded-xl border border-border bg-background/60 p-4">
        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Cover photo
        </p>
        <div className="grid min-w-0 max-w-full gap-4 sm:grid-cols-[8rem_minmax(0,1fr)] sm:items-start">
          {coverUrl ? (
            <RemoteImage
              src={coverUrl}
              alt="Project cover preview"
              className="h-20 w-32 max-w-full rounded-lg border border-border object-cover"
            />
          ) : (
            <span className="grid h-20 w-32 max-w-full place-items-center rounded-lg border border-dashed border-border text-muted-foreground">
              <ImageIcon className="size-5" aria-hidden="true" />
            </span>
          )}
          <div className="grid min-w-0 gap-2">
            <UploadButton
              kind="project"
              label="Upload cover"
              onUploaded={(media) => {
                form.setValue("coverUrl", media.url, { shouldDirty: !project });
                void autoPatchMedia({ coverUrl: media.url });
              }}
            />
            <Input
              aria-label="Cover URL"
              placeholder="…or paste an image URL"
              aria-invalid={Boolean(errors.coverUrl)}
              {...form.register("coverUrl")}
            />
            <FieldMessage message={errors.coverUrl?.message} />
          </div>
        </div>
      </div>

      <div className="space-y-3 rounded-xl border border-border bg-background/60 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Gallery photos ({photos.length})
          </p>
          <UploadButton
            kind="project"
            label="Add photo"
            onUploaded={(media) => {
              const next = [
                ...photos,
                { label: media.originalName, url: media.url, mediaId: media.id },
              ];
              setPhotos(next);
              void autoPatchMedia({ photos: next });
            }}
          />
        </div>
        {photos.length === 0 ? (
          <p className="text-xs text-muted-foreground">No gallery photos yet.</p>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2">
            {photos.map((photo, index) => (
              <li
                key={`${photo.url}-${index}`}
                className="flex gap-3 rounded-lg border border-border p-2"
              >
                <RemoteImage
                  src={photo.url}
                  alt={photo.label}
                  className="h-16 w-24 shrink-0 rounded-md border border-border object-cover"
                />
                <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                  <Input
                    aria-label={`Caption for photo ${index + 1}`}
                    value={photo.label}
                    onChange={(event) =>
                      setPhotos((current) =>
                        current.map((item, position) =>
                          position === index
                            ? { ...item, label: event.target.value }
                            : item,
                        ),
                      )
                    }
                  />
                  <button
                    type="button"
                    className="inline-flex w-fit cursor-pointer items-center gap-1 text-xs text-muted-foreground hover:text-destructive"
                    onClick={() =>
                      setPhotos((current) =>
                        current.filter((_, position) => position !== index),
                      )
                    }
                  >
                    <X className="size-3" aria-hidden="true" />
                    Remove
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="grid gap-3 rounded-xl border border-border bg-background/60 p-4 sm:grid-cols-2">
        <Controller
          control={form.control}
          name="visible"
          render={({ field }) => (
            <label className="flex cursor-pointer items-center justify-between gap-3 text-sm">
              <span>Visible on website</span>
              <Switch
                checked={field.value}
                onCheckedChange={(checked) => {
                  field.onChange(checked === true);
                  onVisibleDraft?.(checked === true);
                }}
              />
            </label>
          )}
        />
        <Controller
          control={form.control}
          name="showImage"
          render={({ field }) => (
            <label className="flex cursor-pointer items-center justify-between gap-3 text-sm">
              <span>Show cover image</span>
              <Switch checked={field.value} onCheckedChange={field.onChange} />
            </label>
          )}
        />
      </div>

      {formError ? <FieldMessage message={formError} /> : null}

      <div className="flex justify-end">
        {project ? (
          <SaveDirtyButton
            type="submit"
            dirty={isDirty}
            saving={form.formState.isSubmitting}
            label="Save project"
          />
        ) : (
          <Button
            type="submit"
            size="lg"
            loading={form.formState.isSubmitting}
          >
            {!form.formState.isSubmitting ? (
              <Plus className="size-4" aria-hidden="true" />
            ) : null}
            {form.formState.isSubmitting ? "Creating…" : "Create project"}
          </Button>
        )}
      </div>
    </form>
  );
}

function Field({
  label,
  id,
  error,
  children,
}: {
  label: string;
  id: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      {children}
      <FieldMessage message={error} />
    </div>
  );
}
