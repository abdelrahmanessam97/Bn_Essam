"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  AlertCircle,
  Bell,
  KeyRound,
  Loader2,
  ShieldCheck,
  Upload,
  User,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { FieldMessage } from "@/components/shared/fieldMessage";
import { PageHeader, SaveDirtyButton } from "@/components/shared/pageHeader";
import { PasswordInput } from "@/components/shared/passwordInput";
import { RemoteImage } from "@/components/shared/RemoteImage";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { apiRequest, applyFieldErrors, peekApiCache } from "@/lib/useApi";
import {
  passwordSchema,
  profileSchema,
  type PasswordValues,
  type ProfileValues,
} from "@/lib/schemas";
import { notifyError, notifySuccess } from "@/lib/toast";
import { useAuthStore } from "@/store/authStore";
import type { AdminPublic, MediaData } from "@/types/api";

export function ProfilePage() {
  const router = useRouter();
  const hydrated = useAuthStore((state) => state.hydrated);
  const accessToken = useAuthStore((state) => state.accessToken);
  const setAdmin = useAuthStore((state) => state.setAdmin);
  const clearSession = useAuthStore((state) => state.clearSession);
  const cachedProfile = peekApiCache<{ success: true; data: AdminPublic }>("/profile");
  const [loadingProfile, setLoadingProfile] = useState(() => !cachedProfile);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(
    () => cachedProfile?.data.avatarUrl ?? null,
  );
  const [profileError, setProfileError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  const profileForm = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: cachedProfile
      ? {
          name: cachedProfile.data.name,
          email: cachedProfile.data.email,
          emailNotifications: cachedProfile.data.notificationPreferences.email,
          pushNotifications: cachedProfile.data.notificationPreferences.push,
          inAppNotifications: cachedProfile.data.notificationPreferences.inApp,
        }
      : {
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

  const emailNotifications = useWatch({
    control: profileForm.control,
    name: "emailNotifications",
  });
  const pushNotifications = useWatch({
    control: profileForm.control,
    name: "pushNotifications",
  });
  const inAppNotifications = useWatch({
    control: profileForm.control,
    name: "inAppNotifications",
  });

  useEffect(() => {
    if (!hydrated || !accessToken) return;
    let active = true;
    const applyProfile = (result: { success: true; data: AdminPublic }) => {
      setAdmin(result.data);
      setAvatarUrl(result.data.avatarUrl);
      profileForm.reset({
        name: result.data.name,
        email: result.data.email,
        emailNotifications: result.data.notificationPreferences.email,
        pushNotifications: result.data.notificationPreferences.push,
        inAppNotifications: result.data.notificationPreferences.inApp,
      });
    };
    const cached = peekApiCache<{ success: true; data: AdminPublic }>("/profile");
    if (cached) {
      queueMicrotask(() => {
        if (!active) return;
        applyProfile(cached);
        setLoadingProfile(false);
      });
      return () => {
        active = false;
      };
    }
    apiRequest<{ success: true; data: AdminPublic }>("/profile")
      .then((result) => {
        if (!active) return;
        applyProfile(result);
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
  }, [hydrated, accessToken, profileForm, setAdmin]);

  function setNotificationPref(
    field: "emailNotifications" | "pushNotifications" | "inAppNotifications",
    nextValue: boolean,
  ) {
    profileForm.setValue(field, nextValue, {
      shouldDirty: true,
      shouldTouch: true,
    });
  }

  async function saveProfile(values: ProfileValues) {
    setProfileError(null);
    try {
      const result = await apiRequest<{ success: true; data: AdminPublic }>(
        "/profile",
        {
          method: "PATCH",
          body: {
            name: values.name,
            email: values.email,
            notificationPreferences: {
              email: values.emailNotifications,
              push: values.pushNotifications,
              inApp: values.inAppNotifications,
            },
          },
        },
      );
      setAdmin(result.data);
      profileForm.reset(values);
      notifySuccess("Profile updated", "Your profile changes have been saved.");
    } catch (error) {
      const message = applyFieldErrors(error, (field, issue) =>
        profileForm.setError(field as keyof ProfileValues, issue),
      );
      setProfileError(message);
      if (message) notifyError("Could not save profile", message);
    }
  }

  async function uploadAvatar(file: File) {
    setProfileError(null);
    setUploadingAvatar(true);
    const form = new FormData();
    form.set("file", file);
    form.set("kind", "avatar");
    try {
      const uploaded = await apiRequest<{ success: true; data: MediaData }>(
        "/media/upload",
        {
          method: "POST",
          form,
        },
      );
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

  return (
    <section
      aria-busy={loadingProfile || undefined}
      className="grid w-full min-w-0 gap-6"
    >
      <PageHeader
        title="Profile"
        description="Manage your admin details, avatar, notifications, and password."
      />

      <form
        className="grid gap-4 rounded-2xl border border-border bg-card p-5 sm:p-6"
        onSubmit={profileForm.handleSubmit(saveProfile)}
        noValidate
      >
        <div className="grid min-w-0 items-center gap-4 border-b border-border pb-4 sm:grid-cols-[auto_minmax(0,1fr)]">
          {loadingProfile ? (
            <Skeleton className="size-16 rounded-full" />
          ) : avatarUrl ? (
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
          <div className="grid min-w-0 gap-1.5">
            <p className="text-sm font-semibold">Profile photo</p>
            {loadingProfile ? (
              <Skeleton className="h-9 w-36 rounded-lg" />
            ) : (
              <>
                <div className="relative inline-flex h-9 w-fit max-w-full overflow-hidden rounded-lg">
                  <label
                    htmlFor="avatar"
                    className={`inline-flex h-9 w-fit max-w-full cursor-pointer items-center gap-2 rounded-lg border border-border bg-background px-3 text-xs font-medium text-foreground transition-colors duration-200 hover:border-primary hover:text-primary ${
                      uploadingAvatar ? "pointer-events-none opacity-60" : ""
                    }`}
                  >
                    {uploadingAvatar ? (
                      <Loader2
                        className="size-3.5 animate-spin"
                        aria-hidden="true"
                      />
                    ) : (
                      <Upload className="size-3.5" aria-hidden="true" />
                    )}
                    <span>
                      {uploadingAvatar ? "Uploading…" : "Upload new photo"}
                    </span>
                  </label>
                  <input
                    id="avatar"
                    type="file"
                    accept="image/*"
                    disabled={uploadingAvatar}
                    className="absolute inset-0 cursor-pointer opacity-0"
                    onChange={(event) => {
                      const file = event.target.files?.[0];
                      if (file) void uploadAvatar(file);
                      event.currentTarget.value = "";
                    }}
                  />
                </div>
              </>
            )}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="name">Name</Label>
            {loadingProfile ? (
              <Skeleton className="h-9 w-full rounded-lg" />
            ) : (
              <>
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
              </>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="email">Email</Label>
            {loadingProfile ? (
              <Skeleton className="h-9 w-full rounded-lg" />
            ) : (
              <>
                <Input
                  id="email"
                  type="email"
                  aria-invalid={Boolean(profileForm.formState.errors.email)}
                  aria-describedby={
                    profileForm.formState.errors.email
                      ? "email-error"
                      : undefined
                  }
                  {...profileForm.register("email")}
                />
                <FieldMessage
                  id="email-error"
                  message={profileForm.formState.errors.email?.message}
                />
              </>
            )}
          </div>
        </div>

        <div className="space-y-3 rounded-xl border border-border bg-background/60 p-4">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            <Bell className="size-3.5 text-primary" aria-hidden="true" />
            <span>Notification preferences</span>
          </div>
          <Toggle
            label="Email notifications"
            loading={loadingProfile}
            checked={Boolean(emailNotifications)}
            onChange={(value) => setNotificationPref("emailNotifications", value)}
          />
          <Toggle
            label="Push notifications"
            loading={loadingProfile}
            checked={Boolean(pushNotifications)}
            onChange={(value) => setNotificationPref("pushNotifications", value)}
          />
          <Toggle
            label="In-app notifications"
            loading={loadingProfile}
            checked={Boolean(inAppNotifications)}
            onChange={(value) => setNotificationPref("inAppNotifications", value)}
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
          {loadingProfile ? (
            <Skeleton className="h-10 w-28 rounded-lg" />
          ) : (
            <SaveDirtyButton
              type="submit"
              dirty={profileForm.formState.isDirty}
              saving={profileForm.formState.isSubmitting}
              label="Save profile"
            />
          )}
        </div>
      </form>

      <form
        className="grid gap-4 rounded-2xl border border-border bg-card p-5 sm:p-6"
        onSubmit={passwordForm.handleSubmit(changePassword)}
        noValidate
      >
        <div className="flex items-center gap-2">
          <KeyRound className="size-4 text-primary" aria-hidden="true" />
          <h2 className="text-base font-semibold">Change password</h2>
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="currentPassword">Current password</Label>
          {loadingProfile ? (
            <Skeleton className="h-9 w-full rounded-lg" />
          ) : (
            <>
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
            </>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="newPassword">New password</Label>
            {loadingProfile ? (
              <Skeleton className="h-9 w-full rounded-lg" />
            ) : (
              <>
                <PasswordInput
                  id="newPassword"
                  autoComplete="new-password"
                  aria-invalid={Boolean(
                    passwordForm.formState.errors.newPassword,
                  )}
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
              </>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="confirmPassword">Confirm password</Label>
            {loadingProfile ? (
              <Skeleton className="h-9 w-full rounded-lg" />
            ) : (
              <>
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
                  message={
                    passwordForm.formState.errors.confirmPassword?.message
                  }
                />
              </>
            )}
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
          {loadingProfile ? (
            <Skeleton className="h-10 w-40 rounded-lg" />
          ) : (
            <Button
              type="submit"
              size="lg"
              disabled={!passwordForm.formState.isDirty}
              loading={passwordForm.formState.isSubmitting}
            >
              {!passwordForm.formState.isSubmitting ? (
                <ShieldCheck className="size-4" aria-hidden="true" />
              ) : null}
              {passwordForm.formState.isSubmitting
                ? "Updating…"
                : "Update password"}
            </Button>
          )}
        </div>
      </form>
    </section>
  );
}

function Toggle({
  label,
  checked,
  loading,
  onChange,
}: {
  label: string;
  checked: boolean;
  loading?: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-3 text-sm">
      <span className="text-foreground/90">{label}</span>
      {loading ? (
        <Skeleton className="h-5 w-9 rounded-full" />
      ) : (
        <Switch
          checked={checked}
          onCheckedChange={(value) => onChange(value === true)}
        />
      )}
    </label>
  );
}
