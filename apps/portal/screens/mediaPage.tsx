"use client";

import {
  Box,
  Briefcase,
  Check,
  Code,
  Copy,
  Cpu,
  Database,
  Download,
  FileText,
  Globe,
  Home,
  Image as ImageIcon,
  Layers,
  Mail,
  Menu,
  Palette,
  Rocket,
  RotateCcw,
  Shield,
  Sparkles,
  Terminal,
  User,
  Zap,
} from "lucide-react";
import { useState } from "react";
import { BrandLogo } from "@/components/shared/brandLogo";
import { ConfirmButton } from "@/components/shared/confirmButton";
import { Card, ErrorBanner, PageHeader } from "@/components/shared/pageHeader";
import { RemoteImage } from "@/components/shared/RemoteImage";
import {
  MediaGridSkeleton,
  ResumeRowSkeleton,
} from "@/components/shared/studioSkeletons";
import { UploadButton } from "@/components/shared/uploadButton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { apiRequest } from "@/lib/api";
import { notifyError, notifySuccess } from "@/lib/toast";
import { useRemote } from "@/lib/useRemote";
import { useThemeStore } from "@/store/themeStore";
import type { MediaData, MediaKind } from "@/types/api";

const ICONS = {
  layers: Layers,
  globe: Globe,
  cpu: Cpu,
  sparkles: Sparkles,
  code: Code,
  shield: Shield,
  rocket: Rocket,
  zap: Zap,
  box: Box,
  database: Database,
  palette: Palette,
  terminal: Terminal,
  briefcase: Briefcase,
  mail: Mail,
  user: User,
  home: Home,
  image: ImageIcon,
  menu: Menu,
} as const;

const TABS: { id: "all" | MediaKind; label: string }[] = [
  { id: "all", label: "All" },
  { id: "image", label: "Images" },
  { id: "logo", label: "Logos" },
  { id: "project", label: "Projects" },
  { id: "avatar", label: "Avatars" },
];

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

async function copyText(text: string, label: string) {
  try {
    await navigator.clipboard.writeText(text);
    notifySuccess("Copied", label);
  } catch {
    notifyError("Could not copy", "Your browser blocked clipboard access.");
  }
}

export function MediaPage() {
  return (
    <section className="grid min-w-0 gap-5">
      <PageHeader
        title="Media & Résumé"
        description="Manage your Brand Logo, upload images, update the downloadable résumé, and pick icon keys."
      />
      <BrandLogoCard />
      <ResumeCard />
      <GalleryCard />
      <IconPickerCard />
    </section>
  );
}

function BrandLogoCard() {
  const logoUrl = useThemeStore((state) => state.logoUrl);
  const setLogoUrl = useThemeStore((state) => state.setLogoUrl);

  return (
    <Card
      title="Brand Logo"
      description="Defaults to the theme-reactive 3D AE Geometric Monogram, or upload a custom SVG/PNG logo."
      icon={<Sparkles className="size-4" aria-hidden="true" />}
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <BrandLogo size="lg" />
          <div>
            <p className="text-sm font-semibold">
              {logoUrl ? "Custom uploaded logo" : "AE Geometric Monogram"}
            </p>
            <p className="text-xs text-muted-foreground">
              {logoUrl
                ? "Active across Admin Studio and favicon."
                : "Automatically adapts to your active Brand Accent & Background."}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <UploadButton
            kind="logo"
            accept="image/*,.svg"
            label="Upload custom logo"
            onUploaded={(media) => {
              setLogoUrl(media.url);
              notifySuccess("Brand logo updated", "Applied across Admin Studio.");
            }}
          />
          {logoUrl ? (
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setLogoUrl(null);
                notifySuccess(
                  "Restored AE Monogram",
                  "Using theme-reactive geometric emblem.",
                );
              }}
            >
              <RotateCcw className="size-3.5" aria-hidden="true" />
              Use AE monogram
            </Button>
          ) : null}
        </div>
      </div>
    </Card>
  );
}

function ResumeCard() {
  const { data, loading, error, reload } = useRemote<{
    success: true;
    data: MediaData | null;
  }>("/media/resume");
  const [removing, setRemoving] = useState(false);
  const resume = data?.data ?? null;

  async function remove() {
    if (!resume) return;
    setRemoving(true);
    try {
      await apiRequest(`/media/${resume.id}`, { method: "DELETE" });
      notifySuccess("Résumé removed", resume.originalName);
      reload();
    } catch (reason) {
      notifyError(
        "Could not remove résumé",
        reason instanceof Error ? reason.message : undefined,
      );
    } finally {
      setRemoving(false);
    }
  }

  return (
    <Card
      title="Résumé file"
      description="Visitors download this from the footer and About page. Any file type works."
      icon={<FileText className="size-4" aria-hidden="true" />}
    >
      {loading && !data ? <ResumeRowSkeleton /> : null}
      {error && !data ? <ErrorBanner message={error} onRetry={reload} /> : null}
      {data ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            {resume ? (
              <>
                <p className="truncate text-sm font-semibold">
                  {resume.originalName}
                </p>
                <p className="text-xs text-muted-foreground">
                  {formatSize(resume.sizeBytes)}
                </p>
              </>
            ) : (
              <p className="text-sm text-muted-foreground">
                No résumé uploaded yet.
              </p>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {resume ? (
              <a
                href={resume.url}
                target="_blank"
                rel="noreferrer"
                download
                className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-lg border border-border bg-background px-3 text-xs font-medium transition-colors duration-200 hover:border-primary hover:text-primary"
              >
                <Download className="size-3.5" aria-hidden="true" />
                Download
              </a>
            ) : null}
            <UploadButton
              kind="resume"
              accept="*/*"
              label={resume ? "Replace résumé" : "Upload résumé"}
              onUploaded={() => reload()}
            />
            {resume ? (
              <ConfirmButton
                label="Remove"
                loading={removing}
                onConfirm={remove}
              />
            ) : null}
          </div>
        </div>
      ) : null}
    </Card>
  );
}

function GalleryCard() {
  const activeLogoUrl = useThemeStore((state) => state.logoUrl);
  const setLogoUrl = useThemeStore((state) => state.setLogoUrl);
  const [tab, setTab] = useState<"all" | MediaKind>("all");
  const [uploadKind, setUploadKind] = useState<MediaKind>("image");
  const [alt, setAlt] = useState("");
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const query = tab === "all" ? "" : `&kind=${tab}`;
  const { data, loading, error, reload } = useRemote<{
    success: true;
    data: MediaData[];
  }>(`/media?page=1&limit=100${query}`);
  const items = (data?.data ?? []).filter((item) => item.kind !== "resume");

  async function remove(item: MediaData) {
    setDeletingId(item.id);
    try {
      await apiRequest(`/media/${item.id}`, { method: "DELETE" });
      if (activeLogoUrl === item.url) setLogoUrl(null);
      notifySuccess("Media deleted", item.originalName);
      reload();
    } catch (reason) {
      notifyError(
        "Could not delete media",
        reason instanceof Error ? reason.message : undefined,
      );
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <Card
      title="Media library"
      description="Images, logos, project photos, and avatars."
      icon={<ImageIcon className="size-4" aria-hidden="true" />}
    >
      <div className="grid min-w-0 items-end gap-3 rounded-xl border border-border bg-background/60 p-3 sm:grid-cols-2 xl:grid-cols-4">
        <div className="flex min-w-[10.5rem] flex-col gap-1.5">
          <Label htmlFor="uploadKind">Upload as</Label>
          <Select
            value={uploadKind}
            onValueChange={(nextValue) =>
              setUploadKind(nextValue as MediaKind)
            }
          >
            <SelectTrigger id="uploadKind">
              <SelectValue placeholder="Choose kind" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="image">Image</SelectItem>
              <SelectItem value="logo">Logo</SelectItem>
              <SelectItem value="project">Project photo</SelectItem>
              <SelectItem value="avatar">Avatar</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="flex min-w-[12rem] flex-1 flex-col gap-1.5">
          <Label htmlFor="mediaAlt">Description (alt text)</Label>
          <Input
            id="mediaAlt"
            value={alt}
            onChange={(event) => setAlt(event.target.value)}
          />
        </div>
        <UploadButton
          kind={uploadKind}
          alt={alt}
          accept="image/*,.svg"
          label="Upload image"
          onUploaded={(media) => {
            setAlt("");
            if (uploadKind === "logo") setLogoUrl(media.url);
            reload();
          }}
        />
      </div>

      <div
        className="mt-4 flex flex-wrap gap-1.5"
        role="tablist"
        aria-label="Media filter"
      >
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={tab === item.id}
            onClick={() => setTab(item.id)}
            className={`cursor-pointer rounded-full border px-3 py-1 text-xs font-medium transition-colors duration-200 ${
              tab === item.id
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border text-muted-foreground hover:border-primary hover:text-foreground"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="mt-4">
        {loading && !data ? <MediaGridSkeleton /> : null}
        {error && !data ? <ErrorBanner message={error} onRetry={reload} /> : null}
        {data && items.length === 0 ? (
          <p className="rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
            No media here yet. Upload your first image above.
          </p>
        ) : null}
        <ul className="grid min-w-0 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {items.map((item) => {
            const isLogo = activeLogoUrl === item.url;
            return (
              <li
                key={item.id}
                className="flex flex-col gap-2 rounded-xl border border-border bg-background/60 p-2.5"
              >
                <RemoteImage
                  src={item.url}
                  alt={item.alt || item.originalName}
                  className="aspect-video w-full rounded-lg border border-border object-cover"
                />
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold">
                    {item.originalName}
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    {item.kind} · {formatSize(item.sizeBytes)}
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => void copyText(item.url, "Image URL copied")}
                      className="inline-flex cursor-pointer items-center gap-1 text-xs text-muted-foreground transition-colors duration-200 hover:text-primary"
                    >
                      <Copy className="size-3.5" aria-hidden="true" />
                      Copy URL
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setLogoUrl(item.url);
                        notifySuccess("Set as Brand Logo", item.originalName);
                      }}
                      className={`inline-flex cursor-pointer items-center gap-1 text-xs font-medium transition-colors duration-200 ${
                        isLogo
                          ? "text-primary"
                          : "text-muted-foreground hover:text-primary"
                      }`}
                    >
                      {isLogo ? "● Active logo" : "Use as logo"}
                    </button>
                  </div>
                  <ConfirmButton
                    size="xs"
                    label="Delete"
                    ariaLabel={`Delete ${item.originalName}`}
                    loading={deletingId === item.id}
                    onConfirm={() => remove(item)}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </Card>
  );
}

function IconPickerCard() {
  const [selected, setSelected] = useState<keyof typeof ICONS>("layers");
  const [copied, setCopied] = useState(false);
  const Selected = ICONS[selected];

  async function pick(key: keyof typeof ICONS) {
    setSelected(key);
    await copyText(key, `Icon key "${key}" copied`);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
  }

  return (
    <Card
      title="Icon picker"
      description="Click an icon to copy its key for capability cards."
      icon={<Sparkles className="size-4" aria-hidden="true" />}
    >
      <div className="flex flex-col gap-4 sm:flex-row">
        <div className="flex shrink-0 flex-col items-center justify-center gap-2 rounded-xl border border-border bg-background/60 p-5 sm:w-40">
          <Selected className="size-8 text-primary" aria-hidden="true" />
          <code className="text-xs text-muted-foreground">{selected}</code>
          <span className="inline-flex h-4 items-center gap-1 text-[11px] text-emerald-400">
            {copied ? (
              <>
                <Check className="size-3" aria-hidden="true" /> Copied
              </>
            ) : null}
          </span>
        </div>
        <ul className="grid flex-1 grid-cols-4 gap-2 sm:grid-cols-6">
          {(Object.keys(ICONS) as (keyof typeof ICONS)[]).map((key) => {
            const Icon = ICONS[key];
            return (
              <li key={key}>
                <button
                  type="button"
                  aria-label={`Copy icon key ${key}`}
                  aria-pressed={selected === key}
                  onClick={() => void pick(key)}
                  className={`flex aspect-square w-full cursor-pointer items-center justify-center rounded-lg border transition-colors duration-200 hover:border-primary hover:text-primary ${
                    selected === key
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-border text-muted-foreground"
                  }`}
                >
                  <Icon className="size-5" aria-hidden="true" />
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </Card>
  );
}
