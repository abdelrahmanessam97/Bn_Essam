"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  AlertCircle,
  Bell,
  KeyRound,
  Loader2,
  RefreshCw,
  Save,
  ShieldCheck,
  Trash2,
  Upload,
  User,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { FieldMessage } from "@/components/shared/fieldMessage";
import { PasswordInput } from "@/components/shared/passwordInput";
import { RemoteImage } from "@/components/shared/RemoteImage";
import { SectionLoader } from "@/components/shared/spinner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { apiRequest, applyFieldErrors } from "@/lib/api";
import {
  passwordSchema,
  profileSchema,
  type PasswordValues,
  type ProfileValues,
} from "@/lib/schemas";
import { notifyError, notifySuccess } from "@/lib/toast";
import { useAuthStore } from "@/store/authStore";
import type { AdminPublic, MediaData } from "@/types/api";

const PROFILE_FIELD_MAP: Record<string, keyof ProfileValues> = {
  name: "name",
  email: "email",
  "notificationPreferences.email": "emailNotifications",
  "notificationPreferences.push": "pushNotifications",
  "notificationPreferences.inApp": "inAppNotifications",
};

export function ProfilePage() {
  const router = useRouter();
  const hydrated = useAuthStore((state) => state.hydrated);
  const accessToken = useAuthStore((state) => state.accessToken);
  const setAdmin = useAuthStore((state) => state.setAdmin);
  const clearSession = useAuthStore((state) => state.clearSession);
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [profileLoaded, setProfileLoaded] = useState(false);
  const [loadNonce, setLoadNonce] = useState(0);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [removingAvatar, setRemovingAvatar] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  const profileForm = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      name: "",
      email: "",
      emailNotifications: true,
      pushNotifications: true,
      inAppNotifications: true,
    },
  });
  const passwordForm = useForm<PasswordValues>({
    resolver: zodResolver(passwordSchema),
    defaultValues: {
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
    },
  });

  useEffect(() => {
    if (!hydrated || !accessToken) return;
    let active = true;
    setLoadingProfile(true);
    setProfileLoaded(false);
    setProfileError(null);
    apiRequest<{ success: true; data: AdminPublic }>("/profile")
      .then((result) => {
        if (!active) return;
        setAdmin(result.data);
        setAvatarUrl(result.data.avatarUrl);
        profileForm.reset({
          name: result.data.name,
          email: result.data.email,
          emailNotifications: result.data.notificationPreferences.email,
          pushNotifications: result.data.notificationPreferences.push,
          inAppNotifications: result.data.notificationPreferences.inApp,
        });
        setProfileLoaded(true);
      })
      .catch((error: unknown) => {
        if (!active) return;
        const message =
          error instanceof Error
            ? error.message
            : "Could not load the profile.";
        setProfileError(message);
        notifyError("Failed to load profile", message);
      })
      .finally(() => {
        if (active) setLoadingProfile(false);
      });
    return () => {
      active = false;
    };
  }, [hydrated, accessToken, profileForm, setAdmin, loadNonce]);

  async function saveProfile(values: ProfileValues) {
    if (!profileLoaded) return;
    setProfileError(null);
    try {
      const result = await apiRequest<{ success: true; data: AdminPublic }>(
        "/profile",
        {
          method: "PATCH",
          body: {
            name: values.name,
            email: values.email,
            avatarUrl,
            notificationPreferences: {
              email: values.emailNotifications,
              push: values.pushNotifications,
              inApp: values.inAppNotifications,
            },
          },
        },
      );
      setAdmin(result.data);
      notifySuccess("Profile updated", "Your profile changes have been saved.");
    } catch (error) {
      const message = applyFieldErrors(error, (field, issue) =>
        profileForm.setError(
          PROFILE_FIELD_MAP[field] ?? (field as keyof ProfileValues),
          issue,
        ),
      );
      setProfileError(message);
      if (message) notifyError("Could not save profile", message);
    }
  }

  async function uploadAvatar(file: File) {
    if (!profileLoaded) return;
    setProfileError(null);
    setUploadingAvatar(true);
    const form = new FormData();
    form.set("file", file);
    form.set("kind", "avatar");
    let uploadedId: string | null = null;
    try {
      const uploaded = await apiRequest<{ success: true; data: MediaData }>(
        "/media/upload",
        {
          method: "POST",
          form,
        },
      );
      uploadedId = uploaded.data.id;
      const result = await apiRequest<{ success: true; data: AdminPublic }>(
        "/profile",
        {
          method: "PATCH",
          body: { avatarUrl: uploaded.data.url },
        },
      );
      setAdmin(result.data);
      setAvatarUrl(result.data.avatarUrl);
      notifySuccess("Avatar uploaded", "Your profile photo has been updated.");
    } catch (error) {
      if (uploadedId) {
        try {
          await apiRequest(`/media/${uploadedId}`, { method: "DELETE" });
        } catch {
          // Keep the original save error even if cleanup fails.
        }
      }
      const message =
        error instanceof Error
          ? error.message
          : "Could not upload the avatar.";
      setProfileError(message);
      notifyError("Upload failed", message);
    } finally {
      setUploadingAvatar(false);
    }
  }

  async function removeAvatar() {
    if (!profileLoaded || !avatarUrl) return;
    setProfileError(null);
    setRemovingAvatar(true);
    try {
      const result = await apiRequest<{ success: true; data: AdminPublic }>(
        "/profile",
        {
          method: "PATCH",
          body: { avatarUrl: null },
        },
      );
      setAdmin(result.data);
      setAvatarUrl(result.data.avatarUrl);
      notifySuccess("Photo removed", "Your profile photo has been removed.");
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Could not remove the profile photo.";
      setProfileError(message);
      notifyError("Could not remove photo", message);
    } finally {
      setRemovingAvatar(false);
    }
  }

  async function changePassword(values: PasswordValues) {
    setPasswordError(null);
    try {
      await apiRequest("/profile/password", { method: "PATCH", body: values });
      notifySuccess(
        "Password updated",
        "Sign in again with your new password.",
      );
      clearSession();
      router.replace("/");
    } catch (error) {
      const message = applyFieldErrors(error, (field, issue) =>
        passwordForm.setError(field as keyof PasswordValues, issue),
      );
      setPasswordError(message);
      if (message) notifyError("Password update failed", message);
    }
  }

  if (loadingProfile) {
    return <SectionLoader label="Loading your profile…" />;
  }

  if (!profileLoaded) {
    return (
      <section className="flex w-full max-w-4xl flex-col gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight">Profile</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage your admin details, avatar, notifications, and password.
          </p>
        </div>
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-destructive/35 bg-destructive/10 px-3 py-2.5 text-xs text-destructive"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <span>{profileError ?? "Could not load the profile."}</span>
        </div>
        <div>
          <Button type="button" onClick={() => setLoadNonce((value) => value + 1)}>
            <RefreshCw className="size-4" aria-hidden="true" />
            Retry
          </Button>
        </div>
      </section>
    );
  }

  const photoBusy = uploadingAvatar || removingAvatar;

  return (
    <section className="flex w-full max-w-4xl flex-col gap-6">
      <div>
        <h1 className="text-xl font-bold tracking-tight">Profile</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Manage your admin details, avatar, notifications, and password.
        </p>
      </div>

      <form
        className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-5 sm:p-6"
        onSubmit={profileForm.handleSubmit(saveProfile)}
        noValidate
      >
        <div className="flex flex-wrap items-center gap-4 border-b border-border pb-4">
          {avatarUrl ? (
            <RemoteImage
              src={avatarUrl}
              alt="Admin avatar"
              className="size-16 rounded-full border border-border object-cover"
            />
          ) : (
            <div className="grid size-16 place-items-center rounded-full border border-border bg-muted text-muted-foreground">
              <User className="size-6" aria-hidden="true" />
            </div>
          )}
          <div className="flex flex-col gap-1.5">
            <p className="text-sm font-semibold">Profile photo</p>
            <div className="flex flex-wrap items-center gap-2">
              <label
                htmlFor="avatar"
                className={`inline-flex h-9 w-fit cursor-pointer items-center gap-2 rounded-lg border border-border bg-background px-3 text-xs font-medium text-foreground transition-colors duration-200 hover:border-primary hover:text-primary ${
                  photoBusy ? "pointer-events-none opacity-60" : ""
                }`}
              >
                {uploadingAvatar ? (
                  <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <Upload className="size-3.5" aria-hidden="true" />
                )}
                <span>{uploadingAvatar ? "Uploading…" : "Upload new photo"}</span>
              </label>
              {avatarUrl ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={photoBusy}
                  onClick={() => void removeAvatar()}
                >
                  {removingAvatar ? (
                    <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <Trash2 className="size-3.5" aria-hidden="true" />
                  )}
                  {removingAvatar ? "Removing…" : "Remove photo"}
                </Button>
              ) : null}
            </div>
            <input
              id="avatar"
              type="file"
              accept="image/*"
              disabled={photoBusy}
              className="sr-only"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) void uploadAvatar(file);
                event.currentTarget.value = "";
              }}
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="name">Name</Label>
            <Input
              id="name"
              aria-invalid={Boolean(profileForm.formState.errors.name)}
              aria-describedby={
                profileForm.formState.errors.name ? "name-error" : undefined
              }
              {...profileForm.register("name")}
            />
            <FieldMessage
              id="name-error"
              message={profileForm.formState.errors.name?.message}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              aria-invalid={Boolean(profileForm.formState.errors.email)}
              aria-describedby={
                profileForm.formState.errors.email ? "email-error" : undefined
              }
              {...profileForm.register("email")}
            />
            <FieldMessage
              id="email-error"
              message={profileForm.formState.errors.email?.message}
            />
          </div>
        </div>

        <div className="space-y-3 rounded-xl border border-border bg-background/60 p-4">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            <Bell className="size-3.5 text-primary" aria-hidden="true" />
            <span>Notification preferences</span>
          </div>
          <Toggle
            label="Email notifications"
            checked={profileForm.watch("emailNotifications")}
            error={profileForm.formState.errors.emailNotifications?.message}
            onChange={(value) =>
              profileForm.setValue("emailNotifications", value)
            }
          />
          <Toggle
            label="Push notifications"
            checked={profileForm.watch("pushNotifications")}
            error={profileForm.formState.errors.pushNotifications?.message}
            onChange={(value) =>
              profileForm.setValue("pushNotifications", value)
            }
          />
          <Toggle
            label="In-app notifications"
            checked={profileForm.watch("inAppNotifications")}
            error={profileForm.formState.errors.inAppNotifications?.message}
            onChange={(value) =>
              profileForm.setValue("inAppNotifications", value)
            }
          />
        </div>

        {profileError ? (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-destructive/35 bg-destructive/10 px-3 py-2.5 text-xs text-destructive"
          >
            <AlertCircle
              className="mt-0.5 size-4 shrink-0"
              aria-hidden="true"
            />
            <span>{profileError}</span>
          </div>
        ) : null}

        <div className="flex justify-end">
          <Button
            type="submit"
            size="lg"
            loading={profileForm.formState.isSubmitting}
          >
            {!profileForm.formState.isSubmitting ? (
              <Save className="size-4" aria-hidden="true" />
            ) : null}
            {profileForm.formState.isSubmitting ? "Saving…" : "Save profile"}
          </Button>
        </div>
      </form>

      <form
        className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-5 sm:p-6"
        onSubmit={passwordForm.handleSubmit(changePassword)}
        noValidate
      >
        <div className="flex items-center gap-2">
          <KeyRound className="size-4 text-primary" aria-hidden="true" />
          <h2 className="text-base font-semibold">Change password</h2>
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="currentPassword">Current password</Label>
          <PasswordInput
            id="currentPassword"
            autoComplete="current-password"
            aria-invalid={Boolean(
              passwordForm.formState.errors.currentPassword,
            )}
            aria-describedby={
              passwordForm.formState.errors.currentPassword
                ? "current-password-error"
                : undefined
            }
            {...passwordForm.register("currentPassword")}
          />
          <FieldMessage
            id="current-password-error"
            message={passwordForm.formState.errors.currentPassword?.message}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="newPassword">New password</Label>
            <PasswordInput
              id="newPassword"
              autoComplete="new-password"
              aria-invalid={Boolean(passwordForm.formState.errors.newPassword)}
              aria-describedby={
                passwordForm.formState.errors.newPassword
                  ? "new-password-error"
                  : undefined
              }
              {...passwordForm.register("newPassword")}
            />
            <FieldMessage
              id="new-password-error"
              message={passwordForm.formState.errors.newPassword?.message}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="confirmPassword">Confirm password</Label>
            <PasswordInput
              id="confirmPassword"
              autoComplete="new-password"
              aria-invalid={Boolean(
                passwordForm.formState.errors.confirmPassword,
              )}
              aria-describedby={
                passwordForm.formState.errors.confirmPassword
                  ? "confirm-password-error"
                  : undefined
              }
              {...passwordForm.register("confirmPassword")}
            />
            <FieldMessage
              id="confirm-password-error"
              message={passwordForm.formState.errors.confirmPassword?.message}
            />
          </div>
        </div>

        {passwordError ? (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-destructive/35 bg-destructive/10 px-3 py-2.5 text-xs text-destructive"
          >
            <AlertCircle
              className="mt-0.5 size-4 shrink-0"
              aria-hidden="true"
            />
            <span>{passwordError}</span>
          </div>
        ) : null}

        <div className="flex justify-end">
          <Button
            type="submit"
            size="lg"
            loading={passwordForm.formState.isSubmitting}
          >
            {!passwordForm.formState.isSubmitting ? (
              <ShieldCheck className="size-4" aria-hidden="true" />
            ) : null}
            {passwordForm.formState.isSubmitting
              ? "Updating…"
              : "Update password"}
          </Button>
        </div>
      </form>
    </section>
  );
}

function Toggle({
  label,
  checked,
  error,
  onChange,
}: {
  label: string;
  checked: boolean;
  error?: string;
  onChange: (value: boolean) => void;
}) {
  return (
    <div className="flex flex-col gap-1">
      <label className="flex cursor-pointer items-center justify-between gap-3 text-sm">
        <span className="text-foreground/90">{label}</span>
        <Switch
          checked={checked}
          onCheckedChange={(value) => onChange(value === true)}
        />
      </label>
      <FieldMessage message={error} />
    </div>
  );
}
