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

const buildOtpTemplate = (otp, isReset = false) => `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>${isReset ? "Password Reset Code" : "Verification Code"}</title>
</head>
<body style="margin: 0; padding: 24px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background-color: #f4f5f7; color: #1e293b;">
  <div style="max-width: 480px; margin: 0 auto; background: #ffffff; border-radius: 8px; padding: 32px; border: 1px solid #e2e8f0;">
    <h2 style="margin: 0 0 16px 0; font-size: 20px; font-weight: 600; color: #0f172a;">
      ${isReset ? "Reset Your Password" : "Verification Code"}
    </h2>
    <p style="margin: 0 0 24px 0; font-size: 14px; line-height: 1.5; color: #475569;">
      ${
        isReset
          ? "Use the following 6-digit code to reset your password. This code expires in 10 minutes."
          : "Use the following 6-digit code to complete your verification. This code expires in 10 minutes."
      }
    </p>
    <div style="background-color: #f8fafc; border: 1px dashed #cbd5e1; border-radius: 6px; padding: 16px; text-align: center; margin-bottom: 24px;">
      <span style="font-size: 32px; font-weight: 700; letter-spacing: 6px; color: ${isReset ? "#dc2626" : "#2563eb"}; font-family: monospace;">
        ${otp}
      </span>
    </div>
    <p style="margin: 0; font-size: 12px; color: #94a3b8; line-height: 1.4;">
      If you did not request this code, you can safely ignore this email.
    </p>
  </div>
</body>
</html>
`;

export async function sendOtpEmail({ email, otp, type = "verification" }) {
  const isReset = type === "reset";
  const mailTransporter = getTransporter();

  return mailTransporter.sendMail({
    from: env.GMAIL_USER,
    to: email,
    subject: isReset ? "Your Password Reset Code" : "Your OTP Verification Code",
    text: `Your 6-digit code is: ${otp}. This code expires in 10 minutes.`,
    html: buildOtpTemplate(otp, isReset),
  });
}