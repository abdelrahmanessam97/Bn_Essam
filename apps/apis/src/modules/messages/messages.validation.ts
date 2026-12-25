import joi from "joi";
import { emailSchema } from "../../middleware/passwordValidation.js";
import type {
  SubmitMessageRequest,
  UpdateMessageReadRequest,
} from "./messages.types.js";

export const submitMessageSchema = joi.object<SubmitMessageRequest>({
  name: joi.string().trim().min(1).max(120).required(),
  email: emailSchema.max(254).required(),
  subject: joi.string().trim().max(160).allow("").default(""),
  message: joi.string().trim().min(1).max(5000).required(),
});

export const updateMessageReadSchema = joi.object<UpdateMessageReadRequest>({
  read: joi.boolean().default(true),
});
