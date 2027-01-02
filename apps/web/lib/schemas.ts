import { z } from "zod";

export type ContactSchemaMessages = {
  nameRequired: string;
  nameMax: string;
  emailRequired: string;
  emailInvalid: string;
  emailMax: string;
  subjectMax: string;
  messageRequired: string;
  messageMax: string;
};

export const defaultContactSchemaMessages: ContactSchemaMessages = {
  nameRequired: "Please enter your name.",
  nameMax: "Name cannot exceed 120 characters.",
  emailRequired: "Please enter your email address.",
  emailInvalid: "Please enter a valid email address.",
  emailMax: "Email cannot exceed 254 characters.",
  subjectMax: "Subject cannot exceed 160 characters.",
  messageRequired: "Please write your project details or message.",
  messageMax: "Message cannot exceed 5000 characters.",
};

export function createContactSchema(
  messages: ContactSchemaMessages = defaultContactSchemaMessages,
) {
  return z.object({
    name: z.string().trim().min(1, messages.nameRequired).max(120, messages.nameMax),
    email: z
      .string()
      .trim()
      .min(1, messages.emailRequired)
      .email(messages.emailInvalid)
      .max(254, messages.emailMax),
    subject: z.string().trim().max(160, messages.subjectMax),
    message: z
      .string()
      .trim()
      .min(1, messages.messageRequired)
      .max(5000, messages.messageMax),
  });
}

export const contactSchema = createContactSchema();

export type ContactFormValues = z.infer<typeof contactSchema>;
