import nodemailer from "nodemailer";
import { env } from "../config/env.js";

let transporter;

function getTransporter() {
  if (transporter) return transporter;

  transporter = nodemailer.createTransport({
    host: "smtp.gmail.com",
    port: 465,
    secure: true,
    pool: true,
    maxConnections: 5,
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 15_000,
    auth: {
      user: env.GMAIL_USER,
      pass: env.GMAIL_PASS,
    },
  });

  return transporter;
}

const buildEmailHtml = ({ title, description, bodyHtml, footer }) => `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>${title}</title>
</head>
<body style="margin: 0; padding: 24px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background-color: #f8f9fa; color: #0f172a;">
  <div style="max-width: 480px; margin: 0 auto; background: #ffffff; border-radius: 12px; padding: 32px; border: 1px solid #e2e8f0;">
    <h2 style="margin: 0 0 12px 0; font-size: 20px; font-weight: 600; color: #0f172a;">
      ${title}
    </h2>
    <p style="margin: 0 0 24px 0; font-size: 14px; line-height: 1.5; color: #475569;">
      ${description}
    </p>
    ${bodyHtml}
    <p style="margin: 0; font-size: 12px; color: #64748b; line-height: 1.5;">
      ${footer}
    </p>
  </div>
</body>
</html>
`;

export async function sendOtpEmail({ email, otp }) {
  const mailTransporter = getTransporter();

  const html = buildEmailHtml({
    title: "Verify your email",
    description:
      "Use the 6-digit code below to complete your Cloud Drive verification. This code expires in 10 minutes.",
    bodyHtml: `
      <div style="background-color: #f8fafc; border: 1px dashed #cbd5e1; border-radius: 8px; padding: 16px; text-align: center; margin-bottom: 24px;">
        <span style="font-size: 32px; font-weight: 700; letter-spacing: 6px; color: #1a56db; font-family: monospace;">
          ${otp}
        </span>
      </div>
    `,
    footer:
      "If you did not request this code, you can safely ignore this email.",
  });

  return mailTransporter.sendMail({
    from: env.GMAIL_USER,
    to: email,
    subject: "Your Cloud Drive verification code",
    text: `Your 6-digit verification code is: ${otp}. This code expires in 10 minutes.`,
    html,
  });
}

export async function sendResetPasswordEmail({ email, resetUrl }) {
  const mailTransporter = getTransporter();

  const html = buildEmailHtml({
    title: "Reset your password",
    description:
      "Click the button below to choose a new Cloud Drive password. This link expires in 15 minutes and can only be used once.",
    bodyHtml: `
      <div style="margin-bottom: 20px;">
        <a
          href="${resetUrl}"
          style="display: inline-block; background-color: #1a56db; color: #ffffff; text-decoration: none; font-size: 14px; font-weight: 500; padding: 11px 20px; border-radius: 6px;"
        >
          Reset password
        </a>
      </div>
      <p style="margin: 0 0 24px 0; font-size: 12px; color: #1a56db; word-break: break-all; font-family: monospace;">
        ${resetUrl}
      </p>
    `,
    footer:
      "If you did not request a password reset, you can safely ignore this email.",
  });

  return mailTransporter.sendMail({
    from: env.GMAIL_USER,
    to: email,
    subject: "Reset your Cloud Drive password",
    text: `Reset your password using this link (expires in 15 minutes): ${resetUrl}`,
    html,
  });
}