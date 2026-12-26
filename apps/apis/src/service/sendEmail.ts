import nodemailer from "nodemailer";
import { env } from "../config/env.js";
import { AppError } from "../utils/index.js";

export interface SendEmailInput {
  to: string;
  replyTo?: string;
  subject: string;
  text: string;
  html: string;
}

export async function sendEmail(input: SendEmailInput): Promise<void> {
  if (!env.SMTP_HOST || !env.SMTP_USER || !env.SMTP_PASSWORD || !env.MAIL_FROM) {
    console.error(
      "Email service is not configured. Set SMTP_HOST, SMTP_USER, SMTP_PASSWORD, and MAIL_FROM.",
    );
    throw new AppError("errors.email.unavailable", 500);
  }

  const transporter = nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    secure: env.SMTP_PORT === 465,
    auth: {
      user: env.SMTP_USER,
      pass: env.SMTP_PASSWORD,
    },
  });

  try {
    await transporter.sendMail({
      from: env.MAIL_FROM,
      to: input.to,
      replyTo: input.replyTo,
      subject: input.subject,
      text: input.text,
      html: input.html,
    });
  } catch (error) {
    console.error("Email send failed:", error);
    throw new AppError("errors.email.unavailable", 500);
  }
}
