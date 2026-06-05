import { serve } from "https://deno.land/std@0.224.0/http/server.ts";
import { SmtpClient } from "https://deno.land/x/smtp@v0.7.0/mod.ts";

interface EmailPayload {
  to: string;
  template: "otp" | "welcome" | "task_completed" | "notification";
  data: Record<string, string>;
}

const client = new SmtpClient();

async function ensureConnected() {
  try {
    await client.connect({
      hostname: Deno.env.get("SMTP_HOST")!,
      port: parseInt(Deno.env.get("SMTP_PORT") ?? "587"),
      username: Deno.env.get("SMTP_USER")!,
      password: Deno.env.get("SMTP_PASSWORD")!,
      tls: true,
    });
  } catch {
    // Already connected
  }
}

function getTemplate(template: string, data: Record<string, string>): { subject: string; html: string } {
  switch (template) {
    case "otp":
      return {
        subject: "Your Task Manager Verification Code",
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto;">
            <div style="background: #111; padding: 24px; text-align: center;">
              <h1 style="color: #fff; margin: 0; font-size: 20px;">Task Manager</h1>
            </div>
            <div style="padding: 32px 24px; background: #f9f9f9;">
              <h2 style="margin: 0 0 8px;">Hi ${data.name ?? "there"},</h2>
              <p style="color: #555; line-height: 1.6;">Your verification code is:</p>
              <div style="text-align: center; margin: 24px 0;">
                <span style="font-size: 36px; font-weight: 700; letter-spacing: 8px; color: #111;">${data.code}</span>
              </div>
              <p style="color: #555; line-height: 1.6;">This code expires in 5 minutes.</p>
              <p style="color: #999; font-size: 12px;">If you didn't request this, please ignore this email.</p>
            </div>
          </div>
        `,
      };
    case "welcome":
      return {
        subject: "Welcome to Task Manager!",
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto;">
            <div style="background: #111; padding: 24px; text-align: center;">
              <h1 style="color: #fff; margin: 0; font-size: 20px;">Task Manager</h1>
            </div>
            <div style="padding: 32px 24px; background: #f9f9f9;">
              <h2 style="margin: 0 0 8px;">Welcome, ${data.name ?? "there"}!</h2>
              <p style="color: #555; line-height: 1.6;">Your account has been verified successfully.</p>
              <p style="color: #555; line-height: 1.6;">Start organizing your tasks and boost your productivity.</p>
            </div>
          </div>
        `,
      };
    case "task_completed":
      return {
        subject: `Task Completed: ${data.task_title ?? ""}`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto;">
            <div style="background: #10b981; padding: 24px; text-align: center;">
              <h1 style="color: #fff; margin: 0; font-size: 20px;">Task Completed ✓</h1>
            </div>
            <div style="padding: 32px 24px; background: #f9f9f9;">
              <h2 style="margin: 0 0 8px;">Great job, ${data.name ?? "there"}!</h2>
              <p style="color: #555; line-height: 1.6;">You completed:</p>
              <div style="background: #fff; border-left: 4px solid #10b981; padding: 12px 16px; margin: 16px 0;">
                <p style="margin: 0; font-weight: 600; font-size: 16px;">${data.task_title}</p>
              </div>
            </div>
          </div>
        `,
      };
    case "notification":
      return {
        subject: data.title ?? "Task Manager Notification",
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto;">
            <div style="background: #3b82f6; padding: 24px; text-align: center;">
              <h1 style="color: #fff; margin: 0; font-size: 20px;">Notification</h1>
            </div>
            <div style="padding: 32px 24px; background: #f9f9f9;">
              <h2 style="margin: 0 0 8px;">Hi ${data.name ?? "there"},</h2>
              <p style="color: #555; line-height: 1.6;">${data.message}</p>
            </div>
          </div>
        `,
      };
    default:
      return { subject: "Task Manager Notification", html: data.message ?? "" };
  }
}

serve(async (req) => {
  try {
    const payload: EmailPayload = await req.json();
    const { to, template, data } = payload;

    const from = Deno.env.get("SMTP_FROM") ?? "noreply@taskmanager.app";
    const { subject, html } = getTemplate(template, data);

    await ensureConnected();
    await client.send({ from, to, subject, content: html, html });

    return new Response(JSON.stringify({ success: true }), {
      headers: { "Content-Type": "application/json" },
      status: 200,
    });
  } catch (error) {
    console.error("Email sending failed:", error);
    return new Response(JSON.stringify({ error: error.message }), {
      headers: { "Content-Type": "application/json" },
      status: 500,
    });
  }
});
