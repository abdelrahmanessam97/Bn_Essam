import joi from "joi";
import {
  confirmPasswordSchema,
  emailSchema,
  newPasswordSchema,
} from "../../middleware/passwordValidation.js";
import type {
  ChangePasswordRequest,
  UpdateProfileRequest,
} from "./profile.types.js";

export const updateProfileSchema = joi.object<UpdateProfileRequest>({
  name: joi.string().trim().min(2).max(80).optional(),
  email: emailSchema.optional(),
  avatarUrl: joi.string().uri().allow("", null).optional(),
  notificationPreferences: joi.object({
    email: joi.boolean().optional(),
    push: joi.boolean().optional(),
    inApp: joi.boolean().optional(),
  }).optional(),
}).min(1);

export const changePasswordSchema = joi.object<ChangePasswordRequest>({
  currentPassword: joi.string().min(1).required(),
  newPassword: newPasswordSchema,
  confirmPassword: confirmPasswordSchema,
});
