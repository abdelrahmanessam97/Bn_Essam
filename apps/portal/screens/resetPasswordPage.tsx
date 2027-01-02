"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, ArrowLeft, CheckCircle2, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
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
import { PasswordInput } from "@/components/shared/passwordInput";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { apiRequest, applyFieldErrors } from "@/lib/useApi";
import { resetPasswordSchema, type ResetPasswordValues } from "@/lib/schemas";
import { notifyError, notifySuccess } from "@/lib/toast";

export function ResetPasswordPage() {
  const preset = useSearchParams().get("otp") ?? "";
  const [message, setMessage] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const form = useForm<ResetPasswordValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { otp: preset, newPassword: "", confirmPassword: "" },
  });

  async function onSubmit(values: ResetPasswordValues) {
    setFormError(null);
    setMessage(null);
    try {
      const result = await apiRequest<{ success: true; message: string }>(
        "/auth/reset-password",
        {
          method: "POST",
          body: values,
          auth: false,
        },
      );
      setMessage(result.message);
      notifySuccess("Password updated", result.message);
      form.reset({ otp: "", newPassword: "", confirmPassword: "" });
    } catch (error) {
      const errorMessage = applyFieldErrors(error, (field, issue) =>
        form.setError(field as keyof ResetPasswordValues, issue),
      );
      setFormError(errorMessage);
      if (errorMessage) notifyError("Reset failed", errorMessage);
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
              Reset password
            </h1>
          </div>
        </div>

        <p className="text-sm leading-6 text-muted-foreground">
          Enter the 6-digit code from the reset email, then choose a strong new
          password.
        </p>

        <div className="mt-4 flex flex-col gap-1.5">
          <Label htmlFor="otp" className="text-[13px] font-semibold">
            Reset code
          </Label>
          <Input
            id="otp"
            inputMode="numeric"
            autoComplete="one-time-code"
            placeholder="000000"
            aria-invalid={Boolean(form.formState.errors.otp)}
            aria-describedby={
              form.formState.errors.otp ? "otp-error" : undefined
            }
            className={authInputClassName}
            {...form.register("otp")}
          />
          <FieldMessage
            id="otp-error"
            message={form.formState.errors.otp?.message}
          />
        </div>

        <div className="mt-4 flex flex-col gap-1.5">
          <Label htmlFor="newPassword" className="text-[13px] font-semibold">
            New password
          </Label>
          <PasswordInput
            id="newPassword"
            autoComplete="new-password"
            placeholder="Min 8 chars, upper, lower & digit"
            aria-invalid={Boolean(form.formState.errors.newPassword)}
            aria-describedby={
              form.formState.errors.newPassword
                ? "new-password-error"
                : undefined
            }
            className={authInputClassName}
            {...form.register("newPassword")}
          />
          <FieldMessage
            id="new-password-error"
            message={form.formState.errors.newPassword?.message}
          />
        </div>

        <div className="mt-4 flex flex-col gap-1.5">
          <Label
            htmlFor="confirmPassword"
            className="text-[13px] font-semibold"
          >
            Confirm password
          </Label>
          <PasswordInput
            id="confirmPassword"
            autoComplete="new-password"
            placeholder="Repeat your new password"
            aria-invalid={Boolean(form.formState.errors.confirmPassword)}
            aria-describedby={
              form.formState.errors.confirmPassword
                ? "confirm-password-error"
                : undefined
            }
            className={authInputClassName}
            {...form.register("confirmPassword")}
          />
          <FieldMessage
            id="confirm-password-error"
            message={form.formState.errors.confirmPassword?.message}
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
            <ShieldCheck className="size-4" aria-hidden="true" />
          ) : null}
          {form.formState.isSubmitting ? "Saving…" : "Save new password"}
        </Button>

        <Link
          href="/"
          className="mt-4 inline-flex cursor-pointer items-center gap-1.5 text-sm text-muted-foreground transition-colors duration-200 hover:text-foreground"
        >
          <ArrowLeft className="size-3.5" aria-hidden="true" />
          <span>Back to sign in</span>
        </Link>
      </form>
    </AuthScreen>
  );
}
