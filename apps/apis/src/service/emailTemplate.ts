export interface PasswordResetTemplateInput {
  name: string;
  code: string;
  expiresInMinutes: number;
}

export interface EmailContent {
  subject: string;
  text: string;
  html: string;
}

export function buildPasswordResetEmail({
  name,
  code,
  expiresInMinutes,
}: PasswordResetTemplateInput): EmailContent {
  const subject = "Your Profile2 Admin password reset code";
  const text = [
    `Hello ${name},`,
    "",
    "We received a request to reset your Profile2 Admin password.",
    `Your reset code is ${code}.`,
    `It expires in ${expiresInMinutes} minutes.`,
    "",
    "If you did not request this, you can safely ignore this email.",
  ].join("\n");

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; color: #1f2937;">
      <h2 style="margin-bottom: 12px;">Reset your password</h2>
      <p>Hello ${escapeHtml(name)},</p>
      <p>We received a request to reset your Profile2 Admin password. This code expires in <strong>${expiresInMinutes} minutes</strong>.</p>
      <p style="margin: 24px 0; font-size: 32px; letter-spacing: 8px; font-weight: 700;">${escapeHtml(code)}</p>
      <p style="font-size: 13px; color: #6b7280; margin-top: 24px;">If you did not request a password reset, you can safely ignore this email.</p>
    </div>
  `.trim();

  return { subject, text, html };
}

export interface ContactMessageTemplateInput {
  name: string;
  email: string;
  subject: string;
  message: string;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function buildContactMessageEmail({
  name,
  email,
  subject,
  message,
}: ContactMessageTemplateInput): EmailContent {
  const topic = subject || "No subject";
  const text = [
    "You received a new message from your portfolio.",
    "",
    `Name: ${name}`,
    `Email: ${email}`,
    `Subject: ${topic}`,
    "",
    message,
  ].join("\n");

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; color: #1f2937;">
      <h2 style="margin-bottom: 12px;">New contact message</h2>
      <p><strong>Name:</strong> ${escapeHtml(name)}</p>
      <p><strong>Email:</strong> ${escapeHtml(email)}</p>
      <p><strong>Subject:</strong> ${escapeHtml(topic)}</p>
      <p style="margin-top: 24px; white-space: pre-wrap; word-break: break-word;">${escapeHtml(message)}</p>
    </div>
  `.trim();

  return { subject: `New contact message from ${name}`, text, html };
}
