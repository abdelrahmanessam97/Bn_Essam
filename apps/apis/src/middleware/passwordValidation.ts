import joi from "joi";

export const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/;
export const PASSWORD_RULE_MESSAGE = "errors.validation.passwordPattern";

export const newPasswordSchema = joi.string()
  .pattern(PASSWORD_REGEX)
  .required()
  .messages({
    "string.pattern.base": PASSWORD_RULE_MESSAGE,
  });

export const confirmPasswordSchema = joi.string()
  .valid(joi.ref("newPassword"))
  .required()
  .messages({
    "any.only": "errors.validation.passwordMismatch",
  });

export const emailSchema = joi.string()
  .trim()
  .email()
  .messages({ "string.email": "errors.validation.email" });
