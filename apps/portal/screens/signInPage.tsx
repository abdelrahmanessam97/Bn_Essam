"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, KeyRound, LogIn } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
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
import { loginSchema, type LoginValues } from "@/lib/schemas";
import { notifyError, notifySuccess } from "@/lib/toast";
import { persistPortalSession } from "@/lib/sessionCookie";
import { useAuthStore } from "@/store/authStore";
import type { AdminPublic } from "@/types/api";

export function SignInPage() {
  const router = useRouter();
  const hydrated = useAuthStore((state) => state.hydrated);
  const accessToken = useAuthStore((state) => state.accessToken);
  const setSession = useAuthStore((state) => state.setSession);
  const [formError, setFormError] = useState<string | null>(null);
  const form = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  useEffect(() => {
    if (hydrated && accessToken) router.replace("/overview");
  }, [hydrated, accessToken, router]);

  async function onSubmit(values: LoginValues) {
    setFormError(null);
    try {
      const result = await apiRequest<{
        success: true;
        data: { admin: AdminPublic; accessToken: string; refreshToken: string };
      }>("/auth/login", { method: "POST", body: values, auth: false });
      setSession(result.data);
      persistPortalSession(true);
      notifySuccess("Welcome back", `Signed in as ${result.data.admin.name}.`);
    } catch (error) {
      const message = applyFieldErrors(error, (field, issue) =>
        form.setError(field as keyof LoginValues, issue),
      );
      setFormError(message);
      if (message) notifyError("Sign in failed", message);
    }
  }

  return (
    <AuthScreen>
      <form
        onSubmit={form.handleSubmit(onSubmit)}
        className={authCardClassName}
        noValidate
      >
        <div className="mb-6 flex items-center gap-3">
          <BrandLogo size="md" />
          <div>
            <p className="text-xs font-medium text-muted-foreground">
              Admin Studio
            </p>
            <h1 className="text-[28px] font-bold leading-[1.1] tracking-[-0.03em]">
              Sign in
            </h1>
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="email" className="text-[13px] font-semibold">
            Email
          </Label>
          <Input
            id="email"
            type="email"
            autoComplete="username"
            placeholder="admin@example.com"
            aria-invalid={Boolean(form.formState.errors.email)}
            aria-describedby={
              form.formState.errors.email ? "email-error" : undefined
            }
            className={authInputClassName}
            {...form.register("email")}
          />
          <FieldMessage
            id="email-error"
            message={form.formState.errors.email?.message}
          />
        </div>

        <div className="mt-4 flex flex-col gap-1.5">
          <Label htmlFor="password" className="text-[13px] font-semibold">
            Password
          </Label>
          <PasswordInput
            id="password"
            autoComplete="current-password"
            placeholder="Enter your password"
            aria-invalid={Boolean(form.formState.errors.password)}
            aria-describedby={
              form.formState.errors.password ? "password-error" : undefined
            }
            className={authInputClassName}
            {...form.register("password")}
          />
          <FieldMessage
            id="password-error"
            message={form.formState.errors.password?.message}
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

        <Button
          className={authSubmitClassName}
          type="submit"
          loading={form.formState.isSubmitting}
        >
          {!form.formState.isSubmitting ? (
            <LogIn className="size-4" aria-hidden="true" />
          ) : null}
          {form.formState.isSubmitting ? "Signing in…" : "Sign in"}
        </Button>

        <Link
          href="/forgot-password"
          className="mt-4 inline-flex cursor-pointer items-center gap-1.5 text-sm text-muted-foreground transition-colors duration-200 hover:text-primary"
        >
          <KeyRound className="size-3.5" aria-hidden="true" />
          <span>Forgot password?</span>
        </Link>
      </form>
    </AuthScreen>
  );
}
