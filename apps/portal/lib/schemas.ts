import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().trim().min(1, "Please enter your email address.").email("Please enter a valid email address."),
  password: z.string().min(1, "Please enter your password."),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().min(1, "Please enter your email address.").email("Please enter a valid email address."),
});

const newPassword = z
  .string()
  .regex(
    /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/,
    "Password must be at least 8 characters and include an uppercase letter, a lowercase letter, and a number.",
  );

export const resetPasswordSchema = z
  .object({
    otp: z
      .string()
      .trim()
      .regex(/^\d{6}$/, "Please enter the 6-digit reset code."),
    newPassword,
    confirmPassword: z.string().min(1, "Please confirm your password."),
  })
  .refine((value) => value.newPassword === value.confirmPassword, {
    message: "The passwords don't match. Please enter the same password again.",
    path: ["confirmPassword"],
  });

export const profileSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters.").max(80),
  email: z.string().trim().email("Please enter a valid email address."),
  emailNotifications: z.boolean(),
  pushNotifications: z.boolean(),
  inAppNotifications: z.boolean(),
});

export const passwordSchema = z
  .object({
    currentPassword: z.string().min(1, "Please enter your current password."),
    newPassword,
    confirmPassword: z.string().min(1, "Please confirm your password."),
  })
  .refine((value) => value.newPassword === value.confirmPassword, {
    message: "The passwords don't match. Please enter the same password again.",
    path: ["confirmPassword"],
  });

const colorValue = z
  .string()
  .trim()
  .regex(
    /^(#([0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})|rgba?\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}(\s*,\s*(0|1|0?\.\d+))?\s*\))$/,
    "Use a hex color like #FE6601 or an rgb()/rgba() value.",
  );

export const themeColorsSchema = z.object({
  bg: colorValue,
  surface: colorValue,
  ink: colorValue,
  muted: colorValue,
  border: colorValue,
  accent: colorValue,
});

export const definitionSchema = z.object({
  category: z.string().trim().min(1, "Please enter a category.").max(60),
  key: z
    .string()
    .trim()
    .min(2, "Key must be at least 2 characters.")
    .max(80)
    .regex(/^[a-z0-9._-]+$/i, "Use letters, numbers, dots, hyphens, or underscores."),
  label: z.string().trim().min(1, "Please enter a label.").max(120),
  meta: z.string().trim().max(240),
  value: z.string(),
  active: z.boolean(),
});

export const languageSchema = z.object({
  code: z
    .string()
    .trim()
    .min(2, "Enter a language code like en, ar, or fr.")
    .regex(/^[a-z]{2,5}(-[a-z0-9]{2,5})?$/i, "Enter a valid language code."),
  name: z.string().trim().min(2, "Please enter the language name.").max(60),
  nativeName: z.string().trim().min(1, "Please enter the native name.").max(60),
  direction: z.enum(["ltr", "rtl"]),
});

const optionalUrl = z
  .string()
  .trim()
  .refine((value) => value === "" || /^https?:\/\//i.test(value), "Enter a valid URL starting with http:// or https://.");

export const projectSchema = z.object({
  titleEn: z.string().trim().min(1, "Please enter the English title.").max(160),
  titleAr: z.string().trim().max(160),
  categoryEn: z.string().trim().max(160),
  categoryAr: z.string().trim().max(160),
  descriptionEn: z.string().trim().max(2000),
  descriptionAr: z.string().trim().max(2000),
  scope: z.string().trim().max(120),
  liveUrl: optionalUrl,
  repoUrl: optionalUrl,
  coverUrl: optionalUrl,
  stack: z.string(),
  highlights: z.string(),
  visible: z.boolean(),
  showImage: z.boolean(),
});

export const messageFilterSchema = z.enum(["all", "unread", "read"]);

export type ThemeColorsValues = z.infer<typeof themeColorsSchema>;
export type DefinitionValues = z.infer<typeof definitionSchema>;
export type LanguageValues = z.infer<typeof languageSchema>;
export type ProjectValues = z.infer<typeof projectSchema>;
export type LoginValues = z.infer<typeof loginSchema>;
export type ForgotPasswordValues = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordValues = z.infer<typeof resetPasswordSchema>;
export type ProfileValues = z.infer<typeof profileSchema>;
export type PasswordValues = z.infer<typeof passwordSchema>;
