"use client";

import { useMemo, useState } from "react";
import { Card, SaveDirtyButton } from "@/components/shared/pageHeader";
import {
  SettingsGrid,
  coerceSettings,
  validateSettings,
  type SettingSpec,
  type SettingValues,
} from "@/components/shared/settingsFields";
import { Skeleton } from "@/components/ui/skeleton";
import { apiRequest, applyFieldErrors } from "@/lib/useApi";
import { notifyError, notifySuccess } from "@/lib/toast";

function defaultForSpec(spec: SettingSpec): string | number | boolean {
  if (spec.type === "switch") return false;
  if (spec.type === "number") return spec.min ?? 0;
  return spec.options?.[0] ?? "";
}

function valuesFromInitial(
  specs: SettingSpec[],
  initial: object,
): SettingValues {
  const source = (initial ?? {}) as Record<
    string,
    string | number | boolean | undefined
  >;
  return Object.fromEntries(
    specs.map((spec) => [
      spec.key,
      source[spec.key] !== undefined ? source[spec.key]! : defaultForSpec(spec),
    ]),
  );
}

export function ThemeGroupSkeletonCard({
  title,
  description,
  specs,
}: {
  title: string;
  description: string;
  specs: SettingSpec[];
}) {
  const fields = specs.filter((spec) => spec.type !== "switch");
  const switches = specs.filter((spec) => spec.type === "switch");

  return (
    <Card title={title} description={description}>
      <div className="grid min-w-0 gap-5">
        {fields.length > 0 ? (
          <div className="grid gap-4 sm:grid-cols-2">
            {fields.map((spec) => (
              <div key={spec.key} className="flex flex-col gap-1.5">
                <span className="text-sm font-medium">{spec.label}</span>
                <Skeleton className="h-9 w-full rounded-lg" />
              </div>
            ))}
          </div>
        ) : null}
        {switches.length > 0 ? (
          <div className="grid gap-3 sm:grid-cols-2">
            {switches.map((spec) => (
              <div
                key={spec.key}
                className="flex items-center justify-between gap-3 rounded-lg border border-border bg-background/60 px-3 py-2.5 text-sm"
              >
                <span>{spec.label}</span>
                <Skeleton className="h-5 w-9 rounded-full" />
              </div>
            ))}
          </div>
        ) : null}
      </div>
    </Card>
  );
}

export function ThemeGroupCard({
  group,
  title,
  description,
  specs,
  initial,
}: {
  group: "motion" | "scroll" | "cursor" | "scene3d";
  title: string;
  description: string;
  specs: SettingSpec[];
  initial: object;
}) {
  const [values, setValues] = useState<SettingValues>(() =>
    valuesFromInitial(specs, initial),
  );
  const [baseline, setBaseline] = useState<SettingValues>(() =>
    valuesFromInitial(specs, initial),
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const dirty = useMemo(
    () =>
      JSON.stringify(coerceSettings(specs, values)) !==
      JSON.stringify(coerceSettings(specs, baseline)),
    [baseline, specs, values],
  );

  function handleChange(key: string, nextRaw: string | number | boolean) {
    setValues((current) => ({ ...current, [key]: nextRaw }));
    setErrors((current) => ({ ...current, [key]: "" }));
  }

  async function save() {
    if (!dirty || saving) return;
    const found = validateSettings(specs, values);
    if (Object.keys(found).length > 0) {
      setErrors(found);
      notifyError("Check the highlighted fields");
      return;
    }

    const payload = coerceSettings(specs, values);
    setSaving(true);
    try {
      await apiRequest("/theme", {
        method: "PATCH",
        body: { [group]: payload },
      });
      setValues(payload);
      setBaseline(payload);
      setErrors({});
      notifySuccess(`${title} saved`);
    } catch (reason) {
      const message = applyFieldErrors(reason, (field, issue) => {
        setErrors((current) => ({
          ...current,
          [field.split(".").pop() ?? field]: issue.message,
        }));
      });
      notifyError(`Could not save ${title.toLowerCase()}`, message ?? undefined);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card title={title} description={description}>
      <div className="-mt-2 mb-4 flex justify-end">
        <SaveDirtyButton
          dirty={dirty}
          saving={saving}
          onClick={() => void save()}
        />
      </div>
      <SettingsGrid
        specs={specs}
        values={values}
        errors={errors}
        onChange={handleChange}
      />
    </Card>
  );
}
