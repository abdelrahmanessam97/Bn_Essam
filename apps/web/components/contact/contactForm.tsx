"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, ArrowRight, CheckCircle2, Loader2 } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { BrandLogo } from "@/components/shared/brandLogo";
import { TiltCard } from "@/components/shared/tiltCard";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { apiRequest, applyFieldErrors, ConnectionError } from "@/lib/useApi";
import { createContactSchema, type ContactFormValues } from "@/lib/schemas";
import { useI18n, usePortfolioStore } from "@/store/portfolioStore";

const PRESET_SCOPES = [
  "Web App / Next.js",
  "Admin Dashboard / CMS",
  "3D / Creative Portfolio",
  "Full-Time Role",
] as const;

const SCOPE_KEYS = ["scopeWeb", "scopeAdmin", "scope3d", "scopeFullTime"] as const;

export function ContactForm({ idPrefix = "contact" }: { idPrefix?: string }) {
  const logoUrl = usePortfolioStore((s) => s.logoUrl);
  const { locale, t } = useI18n();
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [customScopeInput, setCustomScopeInput] = useState("");
  const [customChip, setCustomChip] = useState<string | null>(null);

  const schema = useMemo(
    () =>
      createContactSchema({
        nameRequired: t("validationNameRequired", "Please enter your name."),
        nameMax: t("validationNameMax", "Name cannot exceed 120 characters."),
        emailRequired: t(
          "validationEmailRequired",
          "Please enter your email address.",
        ),
        emailInvalid: t(
          "validationEmailInvalid",
          "Please enter a valid email address.",
        ),
        emailMax: t("validationEmailMax", "Email cannot exceed 254 characters."),
        subjectMax: t(
          "validationSubjectMax",
          "Subject cannot exceed 160 characters.",
        ),
        messageRequired: t(
          "validationMessageRequired",
          "Please write your project details or message.",
        ),
        messageMax: t(
          "validationMessageMax",
          "Message cannot exceed 5000 characters.",
        ),
      }),
    [t],
  );

  const form = useForm<ContactFormValues>({
    resolver: (values, context, options) =>
      zodResolver(schema)(values, context, options),
    mode: "onTouched",
    reValidateMode: "onChange",
    defaultValues: {
      name: "",
      email: "",
      subject: PRESET_SCOPES[0],
      message: "",
    },
  });
  const localeRef = useRef(locale);

  useEffect(() => {
    const fields = Object.keys(form.formState.errors) as Array<
      keyof ContactFormValues
    >;
    if (fields.length > 0) {
      void form.trigger(fields);
    }
    if (localeRef.current !== locale && serverError) {
      setServerError(t("contactErrorTitle", "Could not send message"));
    }
    localeRef.current = locale;
  }, [form, locale, schema, serverError, t]);

  const activeScope = useWatch({ control: form.control, name: "subject" });
  const watchedName = useWatch({ control: form.control, name: "name" });
  const watchedEmail = useWatch({ control: form.control, name: "email" });
  const watchedMessage = useWatch({ control: form.control, name: "message" });
  const { errors, dirtyFields, touchedFields, isSubmitted, isSubmitting } =
    form.formState;

  const showNameError =
    Boolean(errors.name) &&
    (Boolean(dirtyFields.name) || Boolean(touchedFields.name) || isSubmitted);
  const showNameValid =
    !errors.name &&
    Boolean(dirtyFields.name) &&
    (watchedName ?? "").trim().length > 0;

  const showEmailError =
    Boolean(errors.email) &&
    (Boolean(dirtyFields.email) || Boolean(touchedFields.email) || isSubmitted);
  const showEmailValid =
    !errors.email &&
    Boolean(dirtyFields.email) &&
    (watchedEmail ?? "").trim().length > 0;

  const showMessageError =
    Boolean(errors.message) &&
    (Boolean(dirtyFields.message) ||
      Boolean(touchedFields.message) ||
      isSubmitted);
  const showMessageValid =
    !errors.message &&
    Boolean(dirtyFields.message) &&
    (watchedMessage ?? "").trim().length > 0;

  function selectScope(scope: string) {
    form.setValue("subject", scope, { shouldValidate: true });
    if ((PRESET_SCOPES as readonly string[]).includes(scope)) {
      setCustomChip(null);
      setCustomScopeInput("");
    }
  }

  function applyCustomScope() {
    const trimmed = customScopeInput.trim();
    if (!trimmed) return;
    if ((PRESET_SCOPES as readonly string[]).includes(trimmed)) {
      selectScope(trimmed);
      return;
    }
    setCustomChip(trimmed);
    form.setValue("subject", trimmed, { shouldValidate: true });
  }

  async function onSubmit(values: ContactFormValues) {
    setServerError(null);
    setSubmitted(false);
    const subject =
      customScopeInput.trim() || values.subject || PRESET_SCOPES[0];
    try {
      await apiRequest("/messages", {
        method: "POST",
        body: { ...values, subject },
        locale,
      });
      setSubmitted(true);
      setCustomScopeInput("");
      setCustomChip(null);
      form.reset({
        name: "",
        email: "",
        subject: PRESET_SCOPES[0],
        message: "",
      });
      toast.success(t("contactSentTitle", "Message delivered"), {
        description: t(
          "contactSentDesc",
          "Thank you! I reply within 24 hours.",
        ),
      });
    } catch (reason) {
      const rawMessage = applyFieldErrors(reason, (field, issue) => {
        if (field in values) {
          form.setError(field as keyof ContactFormValues, issue);
        }
      });
      const fallbackMessage =
        reason instanceof ConnectionError
          ? t(
              "apiUnreachable",
              "Portfolio API is currently unreachable. Please check your connection and try again.",
            )
          : rawMessage === "errors.generic"
            ? t("somethingWrong", "Something went wrong.")
            : rawMessage;
      if (fallbackMessage) {
        setServerError(fallbackMessage);
        toast.error(t("contactErrorTitle", "Could not send message"), {
          description: fallbackMessage,
        });
      }
    }
  }

  return (
    <TiltCard maxTilt={5} className="rounded-2xl border border-border bg-card">
      <form
        onSubmit={form.handleSubmit(onSubmit)}
        noValidate
        className="space-y-5 p-6 sm:p-8"
      >
        <div className="flex items-start justify-between gap-3 border-b border-border pb-4">
          <div className="min-w-0">
            <div className="text-sm font-bold tracking-wider uppercase">
              {t("formTitleCopy", "Start a Conversation")}
            </div>
            <div className="text-xs text-muted-foreground">
              {t(
                "formHintCopy",
                "Select what you're looking to build & send your brief",
              )}
            </div>
          </div>
          <BrandLogo logoUrl={logoUrl} size="sm" className="opacity-90" />
        </div>

        <div className="space-y-2">
          <Label
            htmlFor={`${idPrefix}-scope`}
            className="display-mono text-xs text-muted-foreground uppercase"
          >
            {t("formScopeLabel", "Project Scope")}
          </Label>
          <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
            {PRESET_SCOPES.map((chip, idx) => {
              const on = activeScope === chip;
              const label = t(SCOPE_KEYS[idx], chip);
              return (
                <button
                  key={chip}
                  type="button"
                  onClick={() => selectScope(chip)}
                  aria-pressed={on}
                  className={`rounded-xl border px-2.5 py-2 text-center text-[11px] leading-snug transition-colors sm:rounded-full sm:px-3 sm:py-1.5 sm:text-xs ${
                    on
                      ? "border-primary bg-primary font-semibold text-primary-foreground"
                      : "border-border text-foreground hover:bg-foreground/8"
                  }`}
                >
                  {label}
                </button>
              );
            })}
            {customChip ? (
              <button
                type="button"
                onClick={() => selectScope(customChip)}
                aria-pressed={activeScope === customChip}
                className="col-span-2 rounded-xl border border-primary bg-primary px-3 py-2 text-center text-[11px] leading-snug font-semibold text-primary-foreground sm:col-span-1 sm:rounded-full sm:py-1.5 sm:text-xs"
              >
                {customChip}
              </button>
            ) : null}
          </div>

          <div className="flex items-center gap-2 pt-1">
            <Input
              id={`${idPrefix}-scope`}
              maxLength={80}
              value={customScopeInput}
              onChange={(e) => {
                setCustomScopeInput(e.target.value);
                if (e.target.value.trim()) {
                  form.setValue("subject", e.target.value.trim());
                }
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  applyCustomScope();
                }
              }}
              placeholder={t("scopeCustomPh", "Or write your own scope")}
              className="h-10 min-w-0 flex-1 rounded-lg bg-card/85"
            />
            <button
              type="button"
              onClick={applyCustomScope}
              className="shrink-0 rounded-full border border-border px-4 py-2 text-xs font-semibold transition-colors hover:border-primary hover:bg-foreground/8"
            >
              {t("scopeAdd", "Add")}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <Label
                htmlFor={`${idPrefix}-name`}
                className="display-mono text-xs text-muted-foreground uppercase"
              >
                {t("fieldName", "Your Name")} *
              </Label>
              {showNameValid ? (
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-400">
                  <CheckCircle2 className="size-3.5 shrink-0" aria-hidden="true" />
                </span>
              ) : null}
            </div>
            <Input
              id={`${idPrefix}-name`}
              autoComplete="name"
              placeholder={t("namePlaceholder", "e.g. Sarah Ahmed")}
              aria-invalid={showNameError}
              aria-describedby={showNameError ? `${idPrefix}-name-err` : undefined}
              className={`rounded-lg bg-card/85 transition-colors ${
                showNameValid
                  ? "border-emerald-500/50 focus-visible:border-emerald-400 focus-visible:ring-emerald-500/25"
                  : ""
              }`}
              {...form.register("name")}
            />
            {showNameError ? (
              <p
                id={`${idPrefix}-name-err`}
                role="alert"
                className="field-err-in inline-flex items-center gap-1.5 text-xs leading-none font-medium text-destructive"
              >
                <AlertCircle
                  className="size-3.5 shrink-0 self-center"
                  aria-hidden="true"
                />
                <span className="leading-snug">{errors.name?.message}</span>
              </p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <Label
                htmlFor={`${idPrefix}-email`}
                className="display-mono text-xs text-muted-foreground uppercase"
              >
                {t("fieldEmail", "Email Address")} *
              </Label>
              {showEmailValid ? (
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-400">
                  <CheckCircle2 className="size-3.5 shrink-0" aria-hidden="true" />
                </span>
              ) : null}
            </div>
            <Input
              id={`${idPrefix}-email`}
              type="email"
              autoComplete="email"
              placeholder={t("emailPlaceholder", "name@company.com")}
              aria-invalid={showEmailError}
              aria-describedby={
                showEmailError ? `${idPrefix}-email-err` : undefined
              }
              className={`rounded-lg bg-card/85 transition-colors ${
                showEmailValid
                  ? "border-emerald-500/50 focus-visible:border-emerald-400 focus-visible:ring-emerald-500/25"
                  : ""
              }`}
              {...form.register("email")}
            />
            {showEmailError ? (
              <p
                id={`${idPrefix}-email-err`}
                role="alert"
                className="field-err-in inline-flex items-center gap-1.5 text-xs leading-none font-medium text-destructive"
              >
                <AlertCircle
                  className="size-3.5 shrink-0 self-center"
                  aria-hidden="true"
                />
                <span className="leading-snug">{errors.email?.message}</span>
              </p>
            ) : null}
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <Label
              htmlFor={`${idPrefix}-message`}
              className="display-mono text-xs text-muted-foreground uppercase"
            >
              {t("fieldMessage", "Tell Me About Your Project")} *
            </Label>
            {showMessageValid ? (
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-400">
                <CheckCircle2 className="size-3.5 shrink-0" aria-hidden="true" />
              </span>
            ) : null}
          </div>
          <Textarea
            id={`${idPrefix}-message`}
            rows={4}
            placeholder={t(
              "messagePlaceholder",
              "Timeline, goals, tech stack, or role details...",
            )}
            aria-invalid={showMessageError}
            aria-describedby={
              showMessageError ? `${idPrefix}-message-err` : undefined
            }
            className={`resize-none rounded-lg bg-card/85 transition-colors ${
              showMessageValid
                ? "border-emerald-500/50 focus-visible:border-emerald-400 focus-visible:ring-emerald-500/25"
                : ""
            }`}
            {...form.register("message")}
          />
          {showMessageError ? (
            <p
              id={`${idPrefix}-message-err`}
              role="alert"
              className="field-err-in inline-flex items-center gap-1.5 text-xs leading-none font-medium text-destructive"
            >
              <AlertCircle
                className="size-3.5 shrink-0 self-center"
                aria-hidden="true"
              />
              <span className="leading-snug">{errors.message?.message}</span>
            </p>
          ) : null}
        </div>

        {serverError ? (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-3 text-xs text-destructive"
          >
            <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <span>{serverError}</span>
          </div>
        ) : null}

        {submitted ? (
          <div
            role="status"
            aria-live="polite"
            className="flex items-center gap-2 rounded-xl border border-primary/40 bg-primary/10 px-4 py-3 text-xs font-semibold text-primary"
          >
            <CheckCircle2 className="size-4 shrink-0" aria-hidden="true" />
            <span>
              {t(
                "contactSentInline",
                "Your message has been delivered directly to the studio inbox.",
              )}
            </span>
          </div>
        ) : null}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <span className="display-mono text-[11px] text-muted-foreground">
            {t("formReplyCopy", "Avg. reply time: < 24 hours")}
          </span>
          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex items-center gap-2 rounded-full bg-primary px-7 py-3 text-xs font-bold tracking-widest text-primary-foreground uppercase transition-all hover:brightness-110 disabled:opacity-60"
          >
            {isSubmitting ? (
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            ) : null}
            <span>
              {isSubmitting
                ? t("sendingBtn", "SENDING…")
                : t("sendBtn", "SEND MESSAGE")}
            </span>
            {!isSubmitting ? (
              <ArrowRight className="icon-dir size-3.5" aria-hidden="true" />
            ) : null}
          </button>
        </div>
      </form>
    </TiltCard>
  );
}
