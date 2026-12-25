import joi from "joi";
import {
  confirmPasswordSchema,
  emailSchema,
  newPasswordSchema,
} from "../../middleware/passwordValidation.js";
import type {
  ForgotPasswordRequest,
  LoginRequest,
  ResetPasswordRequest,
} from "./auth.types.js";

export const loginSchema = joi.object<LoginRequest>({
  email: emailSchema.required(),
  password: joi.string().min(1).required(),
});

export const refreshSchema = joi
  .object({
    "x-refresh-token": joi.string().trim().min(1).required(),
  })
  .unknown(true);

export const logoutSchema = joi
  .object({
    "x-refresh-token": joi.string().trim().min(1).optional(),
  })
  .unknown(true);

export const forgotPasswordSchema = joi.object<ForgotPasswordRequest>({
  email: emailSchema.required(),
});

export const resetPasswordSchema = joi.object<ResetPasswordRequest>({
  otp: joi
    .string()
    .trim()
    .pattern(/^\d{6}$/)
    .required()
    .messages({ "string.pattern.base": "errors.validation.resetCode" }),
  newPassword: newPasswordSchema,
  confirmPassword: confirmPasswordSchema,
});
