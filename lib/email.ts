import { supabase } from "./supabase";
import { EmailDeliveryError } from "./errors";

const EDGE_FUNCTION_URL = `${process.env.EXPO_PUBLIC_SUPABASE_URL}/functions/v1/send-email`;

export type EmailTemplate = "otp" | "welcome" | "task_completed" | "notification";

interface EmailPayload {
  to: string;
  template: EmailTemplate;
  data: Record<string, string>;
}

export async function sendEmail(to: string, template: EmailTemplate, data: Record<string, string>): Promise<void> {
  const { data: session } = await supabase.auth.getSession();
  const token = session?.session?.access_token;

  const res = await fetch(EDGE_FUNCTION_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ to, template, data } as EmailPayload),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new EmailDeliveryError(`Failed to send email: ${err}`, to);
  }
}

export function getOtpEmailTemplate(code: string, name: string): { subject: string; html: string } {
  return {
    subject: "Your Task Manager Verification Code",
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto;">
        <div style="background: #111; padding: 24px; text-align: center;">
          <h1 style="color: #fff; margin: 0; font-size: 20px;">Task Manager</h1>
        </div>
        <div style="padding: 32px 24px; background: #f9f9f9;">
          <h2 style="margin: 0 0 8px;">Hi ${name},</h2>
          <p style="color: #555; line-height: 1.6;">Your verification code is:</p>
          <div style="text-align: center; margin: 24px 0;">
            <span style="font-size: 36px; font-weight: 700; letter-spacing: 8px; color: #111;">${code}</span>
          </div>
          <p style="color: #555; line-height: 1.6;">This code expires in 5 minutes.</p>
          <p style="color: #999; font-size: 12px;">If you didn't request this, please ignore this email.</p>
        </div>
      </div>
    `,
  };
}

export function getWelcomeEmailTemplate(name: string): { subject: string; html: string } {
  return {
    subject: "Welcome to Task Manager!",
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto;">
        <div style="background: #111; padding: 24px; text-align: center;">
          <h1 style="color: #fff; margin: 0; font-size: 20px;">Task Manager</h1>
        </div>
        <div style="padding: 32px 24px; background: #f9f9f9;">
          <h2 style="margin: 0 0 8px;">Welcome, ${name}!</h2>
          <p style="color: #555; line-height: 1.6;">Your account has been verified successfully.</p>
          <p style="color: #555; line-height: 1.6;">Start organizing your tasks and boost your productivity.</p>
          <div style="text-align: center; margin: 24px 0;">
            <a href="taskmanager://(app)" style="background: #111; color: #fff; padding: 12px 32px; text-decoration: none; border-radius: 6px; font-weight: 600;">Get Started</a>
          </div>
        </div>
      </div>
    `,
  };
}

export function getTaskCompletedEmailTemplate(taskTitle: string, userName: string): { subject: string; html: string } {
  return {
    subject: `Task Completed: ${taskTitle}`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto;">
        <div style="background: #10b981; padding: 24px; text-align: center;">
          <h1 style="color: #fff; margin: 0; font-size: 20px;">Task Completed ✓</h1>
        </div>
        <div style="padding: 32px 24px; background: #f9f9f9;">
          <h2 style="margin: 0 0 8px;">Great job, ${userName}!</h2>
          <p style="color: #555; line-height: 1.6;">You completed:</p>
          <div style="background: #fff; border-left: 4px solid #10b981; padding: 12px 16px; margin: 16px 0;">
            <p style="margin: 0; font-weight: 600; font-size: 16px;">${taskTitle}</p>
          </div>
          <p style="color: #555; line-height: 1.6;">Keep up the great work!</p>
        </div>
      </div>
    `,
  };
}

export function getNotificationEmailTemplate(title: string, message: string, userName: string): { subject: string; html: string } {
  return {
    subject: title,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto;">
        <div style="background: #3b82f6; padding: 24px; text-align: center;">
          <h1 style="color: #fff; margin: 0; font-size: 20px;">Notification</h1>
        </div>
        <div style="padding: 32px 24px; background: #f9f9f9;">
          <h2 style="margin: 0 0 8px;">Hi ${userName},</h2>
          <p style="color: #555; line-height: 1.6;">${message}</p>
          <div style="text-align: center; margin: 24px 0;">
            <a href="taskmanager://(app)/notifications" style="background: #3b82f6; color: #fff; padding: 12px 32px; text-decoration: none; border-radius: 6px; font-weight: 600;">View Details</a>
          </div>
        </div>
      </div>
    `,
  };
}
