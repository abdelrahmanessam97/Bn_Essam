"use client";

import { Plus, X } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { ProjectsManager } from "@/components/projects/projectsManager";
import { FieldMessage } from "@/components/shared/fieldMessage";
import {
  Card,
  ErrorBanner,
  PageHeader,
  SaveDirtyButton,
} from "@/components/shared/pageHeader";
import { RemoteImage } from "@/components/shared/RemoteImage";
import { UploadButton } from "@/components/shared/uploadButton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { apiRequest, applyFieldErrors } from "@/lib/api";
import { notifyError, notifySuccess } from "@/lib/toast";
import { useRemote } from "@/lib/useRemote";
import type { CapabilityItem, ContentSection, SiteContent } from "@/types/api";

type Source = "section" | "text" | "link";
type Kind = "text" | "textarea" | "email" | "url";

interface FieldSpec {
  source: Source;
  key: string;
  label: string;
  kind?: Kind;
  required?: boolean;
}

interface SectionConfig {
  backendId?: string;
  fields: FieldSpec[];
  hero?: boolean;
  about?: boolean;
  capabilities?: boolean;
  projects?: boolean;
  resume?: boolean;
  preloader?: boolean;
}

const CONFIG: Record<string, SectionConfig> = {
  navbar: {
    fields: [
      { source: "text", key: "brandPart1", label: "Brand word 1", required: true },
      { source: "text", key: "brandPart2", label: "Brand word 2", required: true },
      { source: "text", key: "brandSub", label: "Brand subtitle" },
      { source: "text", key: "availability", label: "Availability text" },
    ],
  },
  hero: {
    backendId: "hero",
    hero: true,
    fields: [
      { source: "text", key: "heroWord1", label: "Headline word 1", required: true },
      { source: "text", key: "heroWord1b", label: "Headline word 2" },
      { source: "text", key: "heroLine2", label: "Headline line 2" },
      { source: "text", key: "heroLine3", label: "Headline line 3" },
      { source: "text", key: "primaryCta", label: "Primary button text", required: true },
      { source: "text", key: "heroSub", label: "Sub headline", kind: "textarea" },
    ],
  },
  philosophy: {
    backendId: "marquee",
    fields: [
      { source: "section", key: "kicker", label: "Kicker" },
      { source: "section", key: "statement", label: "Statement", kind: "textarea", required: true },
    ],
  },
  projects: {
    backendId: "projects",
    projects: true,
    fields: [
      { source: "section", key: "title", label: "Section title", required: true },
      { source: "section", key: "sideNote", label: "Side note" },
    ],
  },
  capabilities: {
    backendId: "capabilities",
    capabilities: true,
    fields: [
      { source: "section", key: "kicker", label: "Kicker" },
      { source: "section", key: "title", label: "Section title", required: true },
    ],
  },
  arsenal: {
    backendId: "arsenal",
    fields: [
      { source: "section", key: "kicker", label: "Kicker" },
      { source: "section", key: "title", label: "Section title", required: true },
    ],
  },
  experience: {
    backendId: "experience",
    fields: [
      { source: "section", key: "title", label: "Section title", required: true },
      { source: "section", key: "currentRoleBadge", label: "Current-role badge" },
    ],
  },
  contact: {
    backendId: "contact",
    fields: [
      { source: "section", key: "heading", label: "Heading", required: true },
      { source: "link", key: "email", label: "Email shown", kind: "email" },
      { source: "link", key: "phone", label: "Phone shown" },
      { source: "link", key: "location", label: "Location shown" },
      { source: "link", key: "whatsapp", label: "WhatsApp link", kind: "url" },
      { source: "link", key: "github", label: "GitHub link", kind: "url" },
      { source: "link", key: "linkedin", label: "LinkedIn link", kind: "url" },
    ],
  },
  footer: {
    backendId: "footer",
    resume: true,
    fields: [
      { source: "section", key: "line1", label: "Primary greeting line", required: true },
      { source: "section", key: "textMeLabel", label: "Text-me CTA label" },
      { source: "section", key: "resumePrompt", label: "Résumé prompt line" },
      { source: "section", key: "resumeLabel", label: "Résumé link label" },
      { source: "section", key: "dockButton", label: "Floating dock button text" },
      { source: "section", key: "copyright", label: "Copyright signature" },
      { source: "link", key: "github", label: "GitHub URL", kind: "url" },
      { source: "link", key: "linkedin", label: "LinkedIn URL", kind: "url" },
      { source: "link", key: "whatsapp", label: "WhatsApp URL", kind: "url" },
    ],
  },
  about: {
    about: true,
    fields: [
      { source: "text", key: "aboutGreeting", label: "Greeting", required: true },
      { source: "text", key: "aboutName", label: "Full name", required: true },
    ],
  },
  preloader: { preloader: true, fields: [] },
  projectDetail: {
    fields: [{ source: "text", key: "photoCountLabel", label: "Photo count label" }],
  },
};

function hasEditableForm(config: SectionConfig): boolean {
  return Boolean(
    config.fields.length > 0 ||
      config.backendId ||
      config.hero ||
      config.about ||
      config.capabilities,
  );
}

function initialValues(
  config: SectionConfig,
  content: SiteContent,
  section?: ContentSection,
) {
  const values: Record<string, string> = {};
  for (const field of config.fields) {
    const id = `${field.source}.${field.key}`;
    if (field.source === "section")
      values[id] = String(section?.fields[field.key] ?? "");
    else if (field.source === "text")
      values[id] = content.customText[field.key] ?? "";
    else
      values[id] = String(
        (content.links as unknown as Record<string, unknown>)[field.key] ?? "",
      );
  }
  return values;
}

function validate(config: SectionConfig, values: Record<string, string>) {
  const errors: Record<string, string> = {};
  for (const field of config.fields) {
    const id = `${field.source}.${field.key}`;
    const value = (values[id] ?? "").trim();
    if (field.required && !value)
      errors[id] = `Please enter ${field.label.toLowerCase()}.`;
    else if (
      value &&
      field.kind === "email" &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
    )
      errors[id] = "Please enter a valid email address.";
    else if (value && field.kind === "url" && !/^https?:\/\//i.test(value))
      errors[id] = "Enter a valid URL starting with http:// or https://.";
  }
  return errors;
}

function SectionLayoutSkeleton({
  label,
  config,
}: {
  label: string;
  config: SectionConfig;
}) {
  const showSave = hasEditableForm(config);

  return (
    <section role="status" aria-busy="true" className="grid min-w-0 gap-5">
      <span className="sr-only">Loading {label}…</span>
      <PageHeader
        title={label}
        description="Edit the text and settings for this part of the website."
        actions={showSave ? <Skeleton className="h-10 w-28 rounded-lg" /> : undefined}
      />

      {config.fields.length > 0 || config.backendId ? (
        <Card title="Content" description="Text shown in this section.">
          <div className="grid gap-4 sm:grid-cols-2">
            {config.fields.map((field) => {
              const id = `${field.source}.${field.key}`;
              const wide = field.kind === "textarea";
              return (
                <div
                  key={id}
                  className={`flex min-w-0 flex-col gap-1.5 ${wide ? "sm:col-span-2" : ""}`}
                >
                  <span className="text-sm font-medium">{field.label}</span>
                  <Skeleton
                    className={wide ? "h-24 w-full rounded-lg" : "h-9 w-full rounded-lg"}
                  />
                </div>
              );
            })}
          </div>
          {config.backendId ? (
            <div className="mt-5 grid gap-4 border-t border-border pt-5 sm:grid-cols-2">
              <div className="flex items-center justify-between gap-3">
                <span className="text-sm">Show this section on the website</span>
                <Skeleton className="h-5 w-9 rounded-full" />
              </div>
              <div className="flex flex-col gap-1.5">
                <span className="text-sm font-medium">Vertical spacing (px)</span>
                <Skeleton className="h-9 w-full rounded-lg" />
              </div>
            </div>
          ) : null}
        </Card>
      ) : null}

      {config.hero ? (
        <Card title="Hero visual" description="Portrait, frame, and framing.">
          <div className="grid min-w-0 items-center gap-4 sm:grid-cols-[auto_minmax(0,1fr)]">
            <Skeleton className="size-20 rounded-full" />
            <Skeleton className="h-9 w-36 rounded-lg" />
          </div>
          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            <Skeleton className="h-14 w-full rounded-lg" />
            <Skeleton className="h-14 w-full rounded-lg" />
            <Skeleton className="h-14 w-full rounded-lg" />
          </div>
        </Card>
      ) : null}

      {config.about ? (
        <Card title="About portrait" description="Optional portrait on the About page.">
          <div className="grid min-w-0 items-center gap-4 sm:grid-cols-[auto_minmax(0,1fr)]">
            <Skeleton className="size-20 rounded-full" />
            <div className="flex flex-wrap items-center gap-3">
              <Skeleton className="h-9 w-36 rounded-lg" />
              <Skeleton className="h-6 w-28 rounded-full" />
            </div>
          </div>
        </Card>
      ) : null}

      {config.capabilities ? (
        <Card title="Capability cards" description="Title, description, icon key, and tags.">
          <div className="flex flex-col gap-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <div
                key={index}
                className="grid gap-3 rounded-xl border border-border p-3 sm:grid-cols-2"
              >
                <Skeleton className="h-9 w-full" />
                <Skeleton className="h-9 w-full" />
                <Skeleton className="h-16 w-full sm:col-span-2" />
                <Skeleton className="h-9 w-full sm:col-span-2" />
              </div>
            ))}
          </div>
        </Card>
      ) : null}

      {config.projects ? (
        <div className="flex flex-col gap-3">
          <h2 className="text-base font-semibold">Projects &amp; photos</h2>
          <ProjectsManager />
        </div>
      ) : null}
    </section>
  );
}

export function SectionEditorPage({
  sectionId,
  label,
}: {
  sectionId: string;
  label: string;
}) {
  const { data, loading, error, reload } = useRemote<{
    success: true;
    data: SiteContent;
  }>("/content");
  const config = CONFIG[sectionId];

  if (!config) return null;
  if (loading && !data) {
    return <SectionLayoutSkeleton label={label} config={config} />;
  }
  if (error && !data) {
    return (
      <section className="grid min-w-0 gap-5">
        <PageHeader
          title={label}
          description="Edit the text and settings for this part of the website."
        />
        <ErrorBanner message={error} onRetry={reload} />
      </section>
    );
  }
  if (!data) return null;

  return (
    <EditorBody
      key={`${sectionId}-${data.data.updatedAt}`}
      sectionId={sectionId}
      label={label}
      config={config}
      content={data.data}
      onSaved={reload}
    />
  );
}

function EditorBody({
  sectionId,
  label,
  config,
  content,
  onSaved,
}: {
  sectionId: string;
  label: string;
  config: SectionConfig;
  content: SiteContent;
  onSaved: () => void;
}) {
  const section = config.backendId
    ? content.sections.find((item) => item.id === config.backendId)
    : undefined;
  const baselineValues = useMemo(
    () => initialValues(config, content, section),
    [config, content, section],
  );
  const baselinePadding = String(section?.paddingY ?? content.spacing);

  const [values, setValues] = useState(baselineValues);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [visible, setVisible] = useState(section?.visible ?? true);
  const [paddingY, setPaddingY] = useState(baselinePadding);
  const [hero, setHero] = useState(content.heroVisual);
  const [about, setAbout] = useState(content.aboutAvatar);
  const [capabilities, setCapabilities] = useState<CapabilityItem[]>(
    content.capabilities,
  );
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const isDirty = useMemo(() => {
    if (JSON.stringify(values) !== JSON.stringify(baselineValues)) return true;
    if (section && paddingY !== baselinePadding) return true;
    if (section && visible !== (section.visible ?? true)) return true;
    if (config.about && about.show !== content.aboutAvatar.show) return true;
    if (
      config.hero &&
      (hero.zoom !== content.heroVisual.zoom ||
        hero.focusX !== content.heroVisual.focusX ||
        hero.focusY !== content.heroVisual.focusY)
    ) {
      return true;
    }
    if (
      config.capabilities &&
      JSON.stringify(capabilities) !== JSON.stringify(content.capabilities)
    ) {
      return true;
    }
    return false;
  }, [
    baselinePadding,
    baselineValues,
    capabilities,
    config.capabilities,
    config.hero,
    content.capabilities,
    content.heroVisual.focusX,
    content.heroVisual.focusY,
    about.show,
    config.about,
    content.aboutAvatar.show,
    content.heroVisual.zoom,
    hero.focusX,
    hero.focusY,
    hero.zoom,
    paddingY,
    section,
    values,
    visible,
  ]);

  function setValue(id: string, value: string) {
    setValues((current) => ({ ...current, [id]: value }));
    setErrors((current) => ({ ...current, [id]: "" }));
  }

  async function patchHeroPortraitImmediate(url: string) {
    const nextHero = { ...hero, avatarUrl: url };
    setHero(nextHero);
    try {
      await apiRequest("/content", {
        method: "PATCH",
        body: { heroVisual: { avatarUrl: url } },
      });
      notifySuccess("Hero portrait updated");
    } catch (reason) {
      notifyError(
        "Could not save hero portrait",
        reason instanceof Error ? reason.message : undefined,
      );
    }
  }

  async function patchAboutImmediate(patch: Partial<typeof about>) {
    const nextAbout = { ...about, ...patch };
    setAbout(nextAbout);
    try {
      await apiRequest("/content", {
        method: "PATCH",
        body: { aboutAvatar: patch },
      });
      notifySuccess("About portrait updated");
    } catch (reason) {
      notifyError(
        "Could not update about portrait",
        reason instanceof Error ? reason.message : undefined,
      );
    }
  }

  async function save() {
    if (!isDirty) return;
    const found = validate(config, values);
    const padding = Number(paddingY);
    if (section && (Number.isNaN(padding) || padding < 0 || padding > 300)) {
      found["padding"] = "Padding must be a number from 0 to 300.";
    }
    if (
      config.capabilities &&
      capabilities.some((item) => !item.title.trim() || !item.desc.trim())
    ) {
      found["capabilities"] =
        "Every capability needs a title and a description.";
    }
    setErrors(found);
    if (Object.values(found).some(Boolean)) {
      notifyError("Please fix the highlighted fields");
      return;
    }

    setSaving(true);
    setFormError(null);
    try {
      const sectionFields: Record<string, unknown> = {};
      const customText: Record<string, string> = {};
      const links: Record<string, string> = {};
      for (const field of config.fields) {
        const value = (values[`${field.source}.${field.key}`] ?? "").trim();
        if (field.source === "section") sectionFields[field.key] = value;
        else if (field.source === "text") customText[field.key] = value;
        else links[field.key] = value;
      }

      if (section && config.backendId) {
        await apiRequest(`/content/sections/${config.backendId}`, {
          method: "PATCH",
          body: { visible, paddingY: padding, fields: sectionFields },
        });
      }

      const body: Record<string, unknown> = {};
      if (Object.keys(customText).length) body.customText = customText;
      if (Object.keys(links).length) body.links = links;
      if (config.hero) {
        body.heroVisual = {
          zoom: hero.zoom,
          focusX: hero.focusX,
          focusY: hero.focusY,
          avatarUrl: hero.avatarUrl,
        };
      }
      if (config.about) {
        body.aboutAvatar = {
          url: about.url,
          show: about.show,
        };
      }
      if (config.capabilities) {
        body.capabilities = capabilities.map((item) => ({
          title: item.title.trim(),
          desc: item.desc.trim(),
          iconType: item.iconType || "lucide",
          iconVal: item.iconVal.trim() || "sparkles",
          tags: item.tags,
        }));
      }
      if (Object.keys(body).length) {
        await apiRequest("/content", { method: "PATCH", body });
      }

      notifySuccess(`${label} saved`, "Changes are live on the website.");
      onSaved();
    } catch (reason) {
      const message = applyFieldErrors(reason, (field, issue) => {
        setErrors((current) => ({ ...current, [field]: issue.message }));
      });
      setFormError(message);
      notifyError("Could not save", message ?? undefined);
    } finally {
      setSaving(false);
    }
  }

  const showSaveAction = hasEditableForm(config);

  return (
    <section className="grid min-w-0 gap-5">
      <PageHeader
        title={label}
        description="Edit the text and settings for this part of the website."
        actions={
          showSaveAction ? (
            <SaveDirtyButton
              dirty={isDirty}
              saving={saving}
              onClick={() => void save()}
            />
          ) : undefined
        }
      />

      {config.fields.length > 0 || section ? (
        <Card title="Content" description="Text shown in this section.">
          <div className="grid gap-4 sm:grid-cols-2">
            {config.fields.map((field) => {
              const id = `${field.source}.${field.key}`;
              const wide = field.kind === "textarea";
              return (
                <div
                  key={id}
                  className={`flex min-w-0 flex-col gap-1.5 ${wide ? "sm:col-span-2" : ""}`}
                >
                  <Label htmlFor={id}>
                    {field.label}
                    {field.required ? (
                      <span className="text-primary"> *</span>
                    ) : null}
                  </Label>
                  {wide ? (
                    <Textarea
                      id={id}
                      rows={4}
                      aria-invalid={Boolean(errors[id])}
                      value={values[id] ?? ""}
                      onChange={(event) => setValue(id, event.target.value)}
                    />
                  ) : (
                    <Input
                      id={id}
                      type={
                        field.kind === "email"
                          ? "email"
                          : field.kind === "url"
                            ? "url"
                            : "text"
                      }
                      aria-invalid={Boolean(errors[id])}
                      value={values[id] ?? ""}
                      onChange={(event) => setValue(id, event.target.value)}
                    />
                  )}
                  <FieldMessage message={errors[id]} />
                </div>
              );
            })}
          </div>
          {section ? (
            <div className="mt-5 grid gap-4 border-t border-border pt-5 sm:grid-cols-2">
              <label className="flex cursor-pointer items-center justify-between gap-3 text-sm">
                <span>Show this section on the website</span>
                <Switch
                  checked={visible}
                  onCheckedChange={setVisible}
                />
              </label>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="paddingY">Vertical spacing (px)</Label>
                <Input
                  id="paddingY"
                  inputMode="numeric"
                  aria-invalid={Boolean(errors.padding)}
                  value={paddingY}
                  onChange={(event) => {
                    setPaddingY(event.target.value);
                    setErrors((current) => ({ ...current, padding: "" }));
                  }}
                />
                <FieldMessage message={errors.padding} />
              </div>
            </div>
          ) : null}
        </Card>
      ) : null}

      {config.hero ? (
        <Card title="Hero visual" description="Portrait, frame, and framing.">
          <div className="grid min-w-0 items-center gap-4 sm:grid-cols-[auto_minmax(0,1fr)]">
            {hero.avatarUrl ? (
              <RemoteImage
                src={hero.avatarUrl}
                alt="Hero portrait preview"
                className="size-20 max-w-full rounded-full border border-border object-cover"
              />
            ) : (
              <span className="grid size-20 place-items-center rounded-full border border-dashed border-border text-xs text-muted-foreground">
                None
              </span>
            )}
            <UploadButton
              kind="image"
              label="Upload portrait"
              onUploaded={(media) => void patchHeroPortraitImmediate(media.url)}
            />
          </div>
          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            <NumberField
              label="Zoom"
              value={hero.zoom}
              step={0.05}
              onChange={(zoom) => setHero({ ...hero, zoom })}
            />
            <NumberField
              label="Focus X (%)"
              value={hero.focusX}
              onChange={(focusX) => setHero({ ...hero, focusX })}
            />
            <NumberField
              label="Focus Y (%)"
              value={hero.focusY}
              onChange={(focusY) => setHero({ ...hero, focusY })}
            />
          </div>
        </Card>
      ) : null}

      {config.about ? (
        <Card
          title="About portrait"
          description="Optional portrait on the About page. Save this page to apply the show toggle."
        >
          <div className="grid min-w-0 items-center gap-4 sm:grid-cols-[auto_minmax(0,1fr)]">
            {about.url ? (
              <RemoteImage
                src={about.url}
                alt="About portrait preview"
                className="size-20 max-w-full rounded-full border border-border object-cover"
              />
            ) : (
              <span className="grid size-20 place-items-center rounded-full border border-dashed border-border text-xs text-muted-foreground">
                None
              </span>
            )}
            <div className="flex flex-wrap items-center gap-3">
              <UploadButton
                kind="image"
                label="Upload portrait"
                onUploaded={(media) =>
                  void patchAboutImmediate({ url: media.url, show: true })
                }
              />
              <label className="flex cursor-pointer items-center gap-3 text-sm">
                <Switch
                  checked={about.show}
                  onCheckedChange={(show) =>
                    setAbout((current) => ({ ...current, show }))
                  }
                />
                <span>Show portrait</span>
              </label>
            </div>
          </div>
        </Card>
      ) : null}

      {config.capabilities ? (
        <Card
          title="Capability cards"
          description="Title, description, icon key, and tags."
        >
          <div className="flex flex-col gap-4">
            {capabilities.map((item, index) => (
              <div
                key={index}
                className="grid gap-3 rounded-xl border border-border p-3 sm:grid-cols-2"
              >
                <Input
                  aria-label={`Capability ${index + 1} title`}
                  placeholder="Title"
                  value={item.title}
                  onChange={(event) =>
                    updateCapability(index, { title: event.target.value })
                  }
                />
                <Input
                  aria-label={`Capability ${index + 1} icon`}
                  placeholder="Icon key (e.g. layers)"
                  value={item.iconVal}
                  onChange={(event) =>
                    updateCapability(index, { iconVal: event.target.value })
                  }
                />
                <Textarea
                  aria-label={`Capability ${index + 1} description`}
                  className="sm:col-span-2"
                  rows={2}
                  placeholder="Description"
                  value={item.desc}
                  onChange={(event) =>
                    updateCapability(index, { desc: event.target.value })
                  }
                />
                <Input
                  aria-label={`Capability ${index + 1} tags`}
                  className="sm:col-span-2"
                  placeholder="Tags, comma separated"
                  value={item.tags.join(", ")}
                  onChange={(event) =>
                    updateCapability(index, {
                      tags: event.target.value
                        .split(",")
                        .map((tag) => tag.trim())
                        .filter(Boolean),
                    })
                  }
                />
                <button
                  type="button"
                  className="inline-flex w-fit cursor-pointer items-center gap-1 text-xs text-muted-foreground hover:text-destructive"
                  onClick={() =>
                    setCapabilities((current) =>
                      current.filter((_, position) => position !== index),
                    )
                  }
                >
                  <X className="size-3" aria-hidden="true" />
                  Remove card
                </button>
              </div>
            ))}
            <FieldMessage message={errors.capabilities} />
            <Button
              type="button"
              variant="outline"
              className="w-fit"
              onClick={() =>
                setCapabilities((current) => [
                  ...current,
                  {
                    title: "",
                    desc: "",
                    iconType: "lucide",
                    iconVal: "sparkles",
                    tags: [],
                  },
                ])
              }
            >
              <Plus className="size-4" aria-hidden="true" />
              Add capability
            </Button>
            <p className="text-xs text-muted-foreground">
              Need an icon key? Browse them in{" "}
              <Link
                href="/media"
                className="text-primary underline-offset-4 hover:underline"
              >
                Media &amp; Résumé
              </Link>
              .
            </p>
          </div>
        </Card>
      ) : null}

      {config.resume ? (
        <Card
          title="Résumé"
          description="The résumé visitors download from the footer."
        >
          <Link
            href="/media"
            className="inline-flex cursor-pointer items-center gap-2 text-sm text-primary underline-offset-4 hover:underline"
          >
            Manage résumé file
          </Link>
        </Card>
      ) : null}

      {config.preloader ? (
        <Card
          title="Loading screen"
          description="Preloader speed and the loading-screen toggle live in Animations & Layout. Save that page to apply them."
        >
          <Link
            href="/motion"
            className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-primary underline-offset-4 hover:underline"
          >
            Open Animations &amp; Layout
          </Link>
        </Card>
      ) : null}

      {config.projects ? (
        <div className="flex flex-col gap-3">
          <h2 className="text-base font-semibold">Projects &amp; photos</h2>
          <ProjectsManager />
        </div>
      ) : null}

      {formError ? <FieldMessage message={formError} /> : null}
      {!config.fields.length &&
      !section &&
      !config.preloader &&
      !config.projects ? (
        <p className="text-sm text-muted-foreground">
          No editable content for {sectionId}.
        </p>
      ) : null}
    </section>
  );

  function updateCapability(index: number, patch: Partial<CapabilityItem>) {
    setCapabilities((current) =>
      current.map((item, position) =>
        position === index ? { ...item, ...patch } : item,
      ),
    );
  }
}

function NumberField({
  label,
  value,
  step = 1,
  onChange,
}: {
  label: string;
  value: number;
  step?: number;
  onChange: (value: number) => void;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label>{label}</Label>
      <Input
        type="number"
        step={step}
        value={Number.isFinite(value) ? value : 0}
        onChange={(event) => onChange(Number(event.target.value))}
      />
    </div>
  );
}
