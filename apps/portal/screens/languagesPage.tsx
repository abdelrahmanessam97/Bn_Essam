"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  Languages as LanguagesIcon,
  Plus,
  Search,
  Wand2,
} from "lucide-react";
import { useMemo, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { ConfirmButton } from "@/components/shared/confirmButton";
import { FieldMessage } from "@/components/shared/fieldMessage";
import {
  Card,
  ErrorBanner,
  PageHeader,
  SaveDirtyButton,
} from "@/components/shared/pageHeader";
import { SearchableSelect } from "@/components/shared/searchableSelect";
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
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { apiRequest, applyFieldErrors, useApi } from "@/lib/useApi";
import { languageSchema, type LanguageValues } from "@/lib/schemas";
import { notifyError, notifySuccess } from "@/lib/toast";
import type {
  LanguageData,
  LanguageOption,
  LanguageSummary,
} from "@/types/api";

export function LanguagesPage() {
  const list = useApi<{ success: true; data: LanguageSummary[] }>(
    "/languages?page=1&limit=100",
  );
  const options = useApi<{ success: true; data: LanguageOption[] }>(
    "/languages/options",
  );
  const [selectedCode, setSelectedCode] = useState<string | null>(null);
  const [enabledDraft, setEnabledDraft] = useState<Record<string, boolean>>({});
  const [savingEnabled, setSavingEnabled] = useState(false);
  const [deletingCode, setDeletingCode] = useState<string | null>(null);
  const isInitialLoading = list.loading && !list.data;
  const languages = list.data?.data ?? [];
  const active =
    languages.find((item) => item.code === selectedCode) ??
    languages[0] ??
    null;

  function isEnabled(language: LanguageSummary) {
    return enabledDraft[language.code] ?? language.enabled;
  }

  const enabledDirty = languages.some(
    (language) => isEnabled(language) !== language.enabled,
  );

  function toggle(language: LanguageSummary) {
    if (language.isDefault) return;
    setEnabledDraft((current) => ({
      ...current,
      [language.code]: !isEnabled(language),
    }));
  }

  async function saveEnabled() {
    if (!enabledDirty || savingEnabled) return;
    setSavingEnabled(true);
    try {
      for (const language of languages) {
        const nextEnabled = isEnabled(language);
        if (nextEnabled === language.enabled) continue;
        await apiRequest(`/languages/${language.code}`, {
          method: "PATCH",
          body: { enabled: nextEnabled },
        });
      }
      setEnabledDraft({});
      notifySuccess("Languages saved");
      list.reload();
    } catch (reason) {
      notifyError(
        "Could not save languages",
        reason instanceof Error ? reason.message : undefined,
      );
    } finally {
      setSavingEnabled(false);
    }
  }

  async function remove(language: LanguageSummary) {
    setDeletingCode(language.code);
    try {
      await apiRequest(`/languages/${language.code}`, { method: "DELETE" });
      notifySuccess("Language deleted", language.name);
      setSelectedCode(null);
      list.reload();
      options.reload();
    } catch (reason) {
      notifyError(
        "Could not delete language",
        reason instanceof Error ? reason.message : undefined,
      );
    } finally {
      setDeletingCode(null);
    }
  }

  return (
    <section
      aria-busy={isInitialLoading || undefined}
      className="grid min-w-0 gap-5"
    >
      <PageHeader
        title="Languages"
        description="Website languages, text direction, and translations."
      />

      {list.error && !list.data ? (
        <ErrorBanner message={list.error} onRetry={list.reload} />
      ) : null}

      {!list.error || list.data ? (
        <>
          <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_380px]">
            <Card
              title="Website languages"
              icon={<LanguagesIcon className="size-4" aria-hidden="true" />}
            >
              <div className="-mt-2 mb-4 flex justify-end">
                <SaveDirtyButton
                  dirty={enabledDirty}
                  saving={savingEnabled}
                  onClick={() => void saveEnabled()}
                />
              </div>
              {isInitialLoading ? (
                <ul
                  role="status"
                  aria-label="Loading languages"
                  className="flex flex-col gap-2"
                >
                  {Array.from({ length: 3 }).map((_, index) => (
                    <li
                      key={index}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-background/60 px-3.5 py-2.5"
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <Skeleton className="h-4 w-24" />
                        <Skeleton className="h-3.5 w-16" />
                        <Skeleton className="h-5 w-16 rounded-full" />
                      </div>
                      <div className="flex items-center gap-3">
                        <Skeleton className="h-5 w-20 rounded-full" />
                        <Skeleton className="h-7 w-14 rounded-lg" />
                      </div>
                    </li>
                  ))}
                </ul>
              ) : languages.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No languages yet. Add one on the right.
                </p>
              ) : (
                <ul className="flex flex-col gap-2">
                  {languages.map((language) => {
                    const isActive = active?.code === language.code;
                    return (
                      <li
                        key={language.id}
                        className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 ${
                          isActive
                            ? "border-primary bg-primary/5"
                            : "border-border bg-background/60"
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => setSelectedCode(language.code)}
                          aria-current={isActive ? "true" : undefined}
                          className="min-w-0 cursor-pointer text-left"
                        >
                          <span className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-semibold">
                              {language.name}
                            </span>
                            <span className="text-xs text-muted-foreground">
                              {language.nativeName}
                            </span>
                            <span className="rounded-full border border-border px-2 py-0.5 font-mono text-[10px] uppercase">
                              {language.code} · {language.direction}
                            </span>
                            {language.isDefault ? (
                              <span className="rounded-full bg-primary/15 px-2 py-0.5 text-[10px] font-semibold text-primary">
                                Default
                              </span>
                            ) : null}
                          </span>
                        </button>
                        <span className="flex items-center gap-3">
                          <label className="flex cursor-pointer items-center gap-2 text-xs text-muted-foreground">
                            <Switch
                              size="sm"
                              checked={isEnabled(language)}
                              disabled={
                                language.isDefault ||
                                savingEnabled ||
                                deletingCode === language.code
                              }
                              onCheckedChange={() => toggle(language)}
                              aria-label={`Enable ${language.name}`}
                            />
                            Enabled
                          </label>
                          {!language.isDefault ? (
                            <ConfirmButton
                              size="xs"
                              label="Delete"
                              ariaLabel={`Delete ${language.name}`}
                              loading={deletingCode === language.code}
                              disabled={savingEnabled}
                              onConfirm={() => remove(language)}
                            />
                          ) : null}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </Card>

            <AddLanguageCard
              options={options.data?.data ?? []}
              loadingOptions={options.loading && !options.data}
              onAdded={(code) => {
                setSelectedCode(code);
                list.reload();
                options.reload();
              }}
            />
          </div>

          {isInitialLoading ? (
            <TranslationsLayoutSkeleton />
          ) : active ? (
            <TranslationsEditor
              key={active.code}
              code={active.code}
              languageName={active.name}
              direction={active.direction}
            />
          ) : null}
        </>
      ) : null}
    </section>
  );
}

function AddLanguageCard({
  options,
  loadingOptions,
  onAdded,
}: {
  options: LanguageOption[];
  loadingOptions: boolean;
  onAdded: (code: string) => void;
}) {
  const [quickCode, setQuickCode] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const form = useForm<LanguageValues>({
    resolver: zodResolver(languageSchema),
    defaultValues: { code: "", name: "", nativeName: "", direction: "ltr" },
  });
  const errors = form.formState.errors;
  const available = options.filter((option) => !option.added);
  const searchableOptions = useMemo(
    () =>
      available.map((option) => ({
        value: option.code,
        label: option.name,
        sublabel: option.nativeName,
        badge: `${option.code} · ${option.direction}`,
      })),
    [available],
  );

  function prefill(code: string) {
    setQuickCode(code);
    const option = available.find((item) => item.code === code);
    if (!option) return;
    form.setValue("code", option.code, {
      shouldValidate: true,
      shouldDirty: true,
    });
    form.setValue("name", option.name, {
      shouldValidate: true,
      shouldDirty: true,
    });
    form.setValue("nativeName", option.nativeName, {
      shouldValidate: true,
      shouldDirty: true,
    });
    form.setValue("direction", option.direction, { shouldDirty: true });
  }

  async function onSubmit(values: LanguageValues) {
    setFormError(null);
    try {
      const created = await apiRequest<{
        success: true;
        message?: string;
        data: { translations?: Record<string, string> };
      }>("/languages", {
        method: "POST",
        body: { ...values, code: values.code.toLowerCase() },
      });
      const translatedCount = Object.values(
        created.data.translations ?? {},
      ).filter((text) => text.trim()).length;
      if (translatedCount === 0) {
        await apiRequest(`/languages/${values.code.toLowerCase()}/translate`, {
          method: "POST",
        });
      }
      notifySuccess(
        "Language added",
        created.message ||
          (translatedCount > 0
            ? `${values.name} · ${translatedCount} translations`
            : `${values.name} · translations generated`),
      );
      form.reset();
      setQuickCode("");
      onAdded(values.code.toLowerCase());
    } catch (reason) {
      const message = applyFieldErrors(reason, (field, issue) => {
        if (field in values)
          form.setError(field as keyof LanguageValues, issue);
      });
      setFormError(message);
      if (message) notifyError("Could not add language", message);
    }
  }

  return (
    <Card
      title="Add language"
      icon={<Plus className="size-4" aria-hidden="true" />}
    >
      <form
        onSubmit={form.handleSubmit(onSubmit)}
        noValidate
        className="flex flex-col gap-3"
      >
        {loadingOptions ? (
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="lang-option">Quick pick</Label>
            <Skeleton className="h-9 w-full rounded-lg" />
          </div>
        ) : available.length > 0 ? (
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="lang-option">Quick pick</Label>
            <SearchableSelect
              id="lang-option"
              value={quickCode}
              options={searchableOptions}
              placeholder="Choose a language…"
              searchPlaceholder="Search language or code…"
              emptyMessage="No matching language found."
              onSelect={prefill}
            />
          </div>
        ) : null}
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="lang-code">Code</Label>
            <Input
              id="lang-code"
              placeholder="fr"
              aria-invalid={Boolean(errors.code)}
              {...form.register("code")}
            />
            <FieldMessage message={errors.code?.message} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="lang-direction">Direction</Label>
            <Controller
              control={form.control}
              name="direction"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger id="lang-direction">
                    <SelectValue placeholder="Select direction" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ltr">Left to right (LTR)</SelectItem>
                    <SelectItem value="rtl">Right to left (RTL)</SelectItem>
                  </SelectContent>
                </Select>
              )}
            />
          </div>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="lang-name">Name</Label>
          <Input
            id="lang-name"
            placeholder="French"
            aria-invalid={Boolean(errors.name)}
            {...form.register("name")}
          />
          <FieldMessage message={errors.name?.message} />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="lang-native">Native name</Label>
          <Input
            id="lang-native"
            placeholder="Français"
            aria-invalid={Boolean(errors.nativeName)}
            {...form.register("nativeName")}
          />
          <FieldMessage message={errors.nativeName?.message} />
        </div>
        {formError ? <FieldMessage message={formError} /> : null}
        <Button type="submit" loading={form.formState.isSubmitting}>
          {!form.formState.isSubmitting ? (
            <Plus className="size-4" aria-hidden="true" />
          ) : null}
          {form.formState.isSubmitting
            ? "Adding and translating…"
            : "Add language"}
        </Button>
      </form>
    </Card>
  );
}

function TranslationsLayoutSkeleton({
  languageName,
  direction,
}: {
  languageName?: string;
  direction?: string;
}) {
  return (
    <Card
      title={languageName ? `${languageName} translations` : "Translations"}
      description={
        direction
          ? `Loading keys · ${direction.toUpperCase()}`
          : "Loading translation keys…"
      }
    >
      <div role="status" aria-label="Loading translations">
        <div className="grid min-w-0 items-end gap-3 sm:grid-cols-[minmax(0,1fr)_auto]">
          <Skeleton className="h-9 min-w-[12rem] flex-1 rounded-lg" />
          <Skeleton className="h-9 w-36 rounded-lg" />
          <Skeleton className="h-9 w-28 rounded-lg" />
        </div>
        <div className="mt-4 flex flex-wrap items-start gap-2">
          <Skeleton className="h-9 min-w-[12rem] flex-1 rounded-lg" />
          <Skeleton className="h-9 w-24 rounded-lg" />
        </div>
        <div className="mt-4 flex flex-col gap-2">
          {Array.from({ length: 6 }).map((_, index) => (
            <div
              key={index}
              className="grid gap-1.5 sm:grid-cols-[220px_minmax(0,1fr)] sm:items-center"
            >
              <Skeleton className="h-4 w-36" />
              <Skeleton className="h-9 w-full rounded-lg" />
            </div>
          ))}
        </div>
      </div>
    </Card>
  );
}

function TranslationsEditor({
  code,
  languageName,
  direction,
}: {
  code: string;
  languageName: string;
  direction: string;
}) {
  const [version, setVersion] = useState(0);
  const { data, loading, error, reload } = useApi<{
    success: true;
    data: LanguageData;
  }>(`/languages/${code}`);

  if (loading && !data) {
    return (
      <TranslationsLayoutSkeleton
        languageName={languageName}
        direction={direction}
      />
    );
  }
  if (error && !data) return <ErrorBanner message={error} onRetry={reload} />;
  if (!data) return null;

  return (
    <TranslationsBody
      key={`${code}-${version}`}
      language={data.data}
      onSaved={reload}
      onTranslated={() => {
        setVersion((value) => value + 1);
        reload();
      }}
    />
  );
}

function TranslationsBody({
  language,
  onSaved,
  onTranslated,
}: {
  language: LanguageData;
  onSaved: () => void;
  onTranslated: () => void;
}) {
  const [baseline, setBaseline] = useState<Record<string, string>>(() => ({
    ...(language.translations ?? {}),
  }));
  const [entries, setEntries] = useState<Record<string, string>>(() => ({
    ...(language.translations ?? {}),
  }));
  const [search, setSearch] = useState("");
  const [newKey, setNewKey] = useState("");
  const [keyError, setKeyError] = useState("");
  const [saving, setSaving] = useState(false);
  const [translating, setTranslating] = useState(false);

  const isDirty = useMemo(() => {
    const currentKeys = Object.keys(entries);
    const baselineKeys = Object.keys(baseline);
    if (currentKeys.length !== baselineKeys.length) return true;
    return currentKeys.some(
      (key) => !(key in baseline) || entries[key] !== baseline[key],
    );
  }, [entries, baseline]);

  const keys = useMemo(() => {
    const text = search.trim().toLowerCase();
    return Object.keys(entries)
      .filter(
        (key) =>
          !text ||
          key.toLowerCase().includes(text) ||
          entries[key].toLowerCase().includes(text),
      )
      .sort();
  }, [entries, search]);
  const visibleKeys = keys.slice(0, 200);

  function addKey() {
    const key = newKey.trim();
    if (!key) {
      setKeyError("Enter a translation key.");
      return;
    }
    if (key in entries) {
      setKeyError("That key already exists.");
      return;
    }
    setEntries((current) => ({ [key]: "", ...current }));
    setNewKey("");
    setKeyError("");
  }

  async function save() {
    if (!isDirty) return;
    setSaving(true);
    try {
      await apiRequest(`/languages/${language.code}`, {
        method: "PATCH",
        body: { translations: entries },
      });
      setBaseline({ ...entries });
      notifySuccess("Translations saved", language.name);
      onSaved();
    } catch (reason) {
      notifyError(
        "Could not save translations",
        reason instanceof Error ? reason.message : undefined,
      );
    } finally {
      setSaving(false);
    }
  }

  async function translate() {
    setTranslating(true);
    try {
      await apiRequest(`/languages/${language.code}/translate`, {
        method: "POST",
      });
      notifySuccess("Auto-translate complete", language.name);
      onTranslated();
    } catch (reason) {
      notifyError(
        "Could not auto-translate",
        reason instanceof Error ? reason.message : undefined,
      );
    } finally {
      setTranslating(false);
    }
  }

  return (
    <Card
      title={`${language.name} translations`}
      description={`${Object.keys(entries).length} keys · ${language.direction.toUpperCase()}`}
    >
      <div className="grid min-w-0 items-end gap-3 sm:grid-cols-[minmax(0,1fr)_auto]">
        <div className="relative min-w-[12rem] flex-1">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            aria-label="Search translations"
            placeholder="Search keys or text…"
            className="ps-9"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>
        <Button
          type="button"
          variant="outline"
          loading={translating}
          disabled={saving}
          onClick={() => void translate()}
        >
          {!translating ? (
            <Wand2 className="size-4" aria-hidden="true" />
          ) : null}
          Auto-translate
        </Button>
        <SaveDirtyButton
          size="default"
          dirty={isDirty}
          saving={saving}
          label="Save translations"
          onClick={() => void save()}
        />
      </div>

      <div className="mt-4 flex flex-wrap items-start gap-2">
        <div className="flex min-w-[12rem] flex-1 flex-col gap-1">
          <Input
            aria-label="New translation key"
            placeholder="New key, e.g. navWork"
            aria-invalid={Boolean(keyError)}
            value={newKey}
            onChange={(event) => {
              setNewKey(event.target.value);
              setKeyError("");
            }}
          />
          <FieldMessage message={keyError} />
        </div>
        <Button type="button" variant="outline" onClick={addKey}>
          <Plus className="size-4" aria-hidden="true" />
          Add key
        </Button>
      </div>

      {keys.length === 0 ? (
        <p className="mt-4 rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
          No translations match.
        </p>
      ) : (
        <ul className="mt-4 flex max-h-[28rem] flex-col gap-2 overflow-y-auto pe-1">
          {visibleKeys.map((key) => (
            <li
              key={key}
              className="grid gap-1.5 sm:grid-cols-[220px_minmax(0,1fr)] sm:items-center"
            >
              <code
                className="truncate text-xs text-muted-foreground"
                title={key}
              >
                {key}
              </code>
              <Input
                aria-label={`Translation for ${key}`}
                dir={language.direction}
                value={entries[key]}
                onChange={(event) =>
                  setEntries((current) => ({
                    ...current,
                    [key]: event.target.value,
                  }))
                }
              />
            </li>
          ))}
        </ul>
      )}
      {keys.length > visibleKeys.length ? (
        <p className="mt-2 text-xs text-muted-foreground">
          Showing the first {visibleKeys.length} of {keys.length}. Use search to
          narrow down.
        </p>
      ) : null}
    </Card>
  );
}
