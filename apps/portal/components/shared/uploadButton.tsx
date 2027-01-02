"use client";

import { Loader2, Upload } from "lucide-react";
import { useId, useRef, useState } from "react";
import { apiRequest } from "@/lib/useApi";
import { notifyError, notifySuccess } from "@/lib/toast";
import type { MediaData, MediaKind } from "@/types/api";

export function UploadButton({
  kind,
  label = "Upload",
  accept = "image/*",
  alt = "",
  onUploaded,
}: {
  kind: MediaKind;
  label?: string;
  accept?: string;
  alt?: string;
  onUploaded: (media: MediaData) => void | Promise<void>;
}) {
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  async function handle(file: File) {
    setBusy(true);
    const form = new FormData();
    form.set("file", file);
    form.set("kind", kind);
    if (alt) form.set("alt", alt);
    try {
      const result = await apiRequest<{ success: true; data: MediaData }>("/media/upload", {
        method: "POST",
        form,
      });
      notifySuccess("Upload complete", file.name);
      await onUploaded(result.data);
    } catch (error) {
      notifyError("Upload failed", error instanceof Error ? error.message : undefined);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="relative inline-flex h-9 w-fit max-w-full overflow-hidden rounded-lg">
      <button
        type="button"
        disabled={busy}
        aria-controls={id}
        className={`inline-flex h-9 w-fit max-w-full cursor-pointer items-center gap-2 rounded-lg border border-border bg-background px-3 text-xs font-medium transition-colors duration-200 hover:border-primary hover:text-primary ${
          busy ? "pointer-events-none opacity-60" : ""
        }`}
        onClick={() => inputRef.current?.click()}
      >
        {busy ? (
          <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
        ) : (
          <Upload className="size-3.5" aria-hidden="true" />
        )}
        <span>{busy ? "Uploading…" : label}</span>
      </button>
      <input
        ref={inputRef}
        id={id}
        type="file"
        accept={accept}
        disabled={busy}
        tabIndex={-1}
        aria-hidden="true"
        className="pointer-events-none absolute h-px w-px overflow-hidden opacity-0"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) void handle(file);
          event.currentTarget.value = "";
        }}
      />
    </div>
  );
}
