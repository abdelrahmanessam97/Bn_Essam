import joi from "joi";
import type { UploadMediaBody } from "./media.types.js";

export const uploadMediaSchema = joi.object<UploadMediaBody>({
  kind: joi.string()
    .valid("image", "logo", "project", "avatar", "resume")
    .default("image"),
  alt: joi.string().trim().max(200).allow("").default(""),
});
