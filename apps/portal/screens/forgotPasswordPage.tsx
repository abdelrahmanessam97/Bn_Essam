"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, ArrowLeft, CheckCircle2, KeyRound, Send } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import {
  AuthScreen,
  authCardClassName,
  authInputClassName,
  authSubmitClassName,
} from "@/components/shared/authScreen";
import { BrandLogo } from "@/components/shared/brandLogo";
import { FieldMessage } from "@/components/shared/fieldMessage";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { apiRequest, applyFieldErrors } from "@/lib/useApi";
import { forgotPasswordSchema, type ForgotPasswordValues } from "@/lib/schemas";
import { notifyError, notifySuccess } from "@/lib/toast";

export function ForgotPasswordPage() {
  const [message, setMessage] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const form = useForm<ForgotPasswordValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: "" },
  });

  async function onSubmit(values: ForgotPasswordValues) {
    setFormError(null);
    setMessage(null);
    try {
      const result = await apiRequest<{ success: true; message: string }>(
        "/auth/forgot-password",
        {
          method: "POST",
          body: values,
          auth: false,
        },
      );
      setMessage(result.message);
      notifySuccess("Reset instructions sent", result.message);
    } catch (error) {
      const errorMessage = applyFieldErrors(error, (field, issue) =>
        form.setError(field as keyof ForgotPasswordValues, issue),
      );
      setFormError(errorMessage);
      if (errorMessage) notifyError("Request failed", errorMessage);
    }
  }

  return (
    <AuthScreen>
      <form
        onSubmit={form.handleSubmit(onSubmit)}
        className={authCardClassName}
        noValidate
      >
        <div className="mb-5 flex items-center gap-3">
          <BrandLogo size="md" />
          <div>
            <p className="text-xs font-medium text-muted-foreground">
              Admin Studio
            </p>
            <h1 className="text-[26px] font-bold leading-[1.1] tracking-[-0.03em]">
              Forgot password
            </h1>
          </div>
        </div>

        <p className="text-sm leading-6 text-muted-foreground">
          Enter the admin email. If an account exists, a reset code is sent to
          your inbox.
        </p>

        <div className="mt-4 flex flex-col gap-1.5">
          <Label htmlFor="email" className="text-[13px] font-semibold">
            Email
          </Label>
          <Input
            id="email"
            type="email"
            placeholder="admin@example.com"
            aria-invalid={Boolean(form.formState.errors.email)}
            aria-describedby={
              form.formState.errors.email ? "forgot-email-error" : undefined
            }
            className={authInputClassName}
            {...form.register("email")}
          />
          <FieldMessage
            id="forgot-email-error"
            message={form.formState.errors.email?.message}
          />
        </div>

        {formError ? (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2.5 text-xs leading-5 text-amber-300"
          >
            <AlertCircle
              className="mt-0.5 size-4 shrink-0"
              aria-hidden="true"
            />
            <span>{formError}</span>
          </div>
        ) : null}

        {message ? (
          <div
            role="status"
            className="mt-4 flex items-start gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2.5 text-xs leading-5 text-emerald-300"
          >
            <CheckCircle2
              className="mt-0.5 size-4 shrink-0"
              aria-hidden="true"
            />
            <span>{message}</span>
          </div>
        ) : null}

        <Button
          className={authSubmitClassName}
          type="submit"
          loading={form.formState.isSubmitting}
        >
          {!form.formState.isSubmitting ? (
            <Send className="size-4" aria-hidden="true" />
          ) : null}
          {form.formState.isSubmitting ? "Sending…" : "Send reset code"}
        </Button>

        <div className="mt-5 flex flex-col gap-2 text-sm">
          <Link
            href="/reset-password"
            className="inline-flex cursor-pointer items-center gap-1.5 text-muted-foreground transition-colors duration-200 hover:text-primary"
          >
            <KeyRound className="size-3.5" aria-hidden="true" />
            <span>Enter a reset code</span>
          </Link>
          <Link
            href="/"
            className="inline-flex cursor-pointer items-center gap-1.5 text-muted-foreground transition-colors duration-200 hover:text-foreground"
          >
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            <span>Back to sign in</span>
          </Link>
        </div>
      </form>
    </AuthScreen>
  );
}
