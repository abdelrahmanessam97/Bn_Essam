import joi from "joi";
import type { RegisterDeviceRequest } from "./notifications.types.js";

const deviceTokenSchema = joi.string().trim().min(1).max(4096).required();

export const deviceTokenHeaderSchema = joi
  .object({
    "x-device-token": deviceTokenSchema,
  })
  .unknown(true);

export const registerDeviceSchema = joi.object<RegisterDeviceRequest>({
  platform: joi.string().valid("web", "android", "ios").required(),
});
