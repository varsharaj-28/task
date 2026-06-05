import { supabase, type AppRole } from "./supabase";
import { AuthenticationError, VerificationCodeError, OTPExpiredError } from "./errors";
import { sendEmail } from "./email";
import { captureWithContext } from "./sentry";

const _pendingPassword: Record<string, string> = {};

export function storePendingPassword(email: string, password: string) {
  _pendingPassword[email] = password;
}

export function getPendingPassword(email: string): string | undefined {
  return _pendingPassword[email];
}

export function clearPendingPassword(email: string) {
  delete _pendingPassword[email];
}

export async function signUp(email: string, password: string, fullName: string) {
  const res = await fetch(
    `${process.env.EXPO_PUBLIC_SUPABASE_URL}/functions/v1/auth-signup`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password, fullName }),
    }
  );

  const data = await res.json();

  if (!res.ok) {
    captureWithContext(new Error(data.error), {
      tags: { error_type: "RegistrationFailure" },
      extra: { email, screen: "Register" },
    });
    throw new AuthenticationError(data.error ?? "Sign-up failed", undefined, email);
  }

  storePendingPassword(email, password);
  return { user: data.user } as any;
}

export async function signIn(email: string, password: string) {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    captureWithContext(error, {
      tags: { error_type: "LoginFailure" },
      extra: { email, screen: "Login" },
    });
    if (error.message.toLowerCase().includes("email not confirmed")) {
      throw new AuthenticationError("Email not verified. Please verify your email first.", undefined, email);
    }
    throw new AuthenticationError(error.message, undefined, email);
  }
  return data;
}

export async function signOut() {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}

export async function hasRole(role: AppRole): Promise<boolean> {
  const { data: userRes } = await supabase.auth.getUser();
  if (!userRes.user) return false;
  const { data, error } = await supabase.rpc("has_role", {
    _user_id: userRes.user.id,
    _role: role,
  });
  if (error) return false;
  return Boolean(data);
}

export async function getUserRole(): Promise<AppRole | null> {
  const { data: userRes } = await supabase.auth.getUser();
  if (!userRes.user) return null;
  const { data, error } = await supabase.rpc("get_user_role", {
    _user_id: userRes.user.id,
  });
  if (error) return null;
  return data as AppRole;
}

export async function getUserProfile() {
  const { data: userRes } = await supabase.auth.getUser();
  if (!userRes.user) return null;
  return {
    id: userRes.user.id,
    email: userRes.user.email,
    fullName: userRes.user.user_metadata?.full_name ?? "",
    createdAt: userRes.user.created_at,
  };
}

export async function generateAndSendOTP(userId: string, email: string, fullName: string) {
  try {
    const { data, error } = await supabase.rpc("create_verification_code", {
      _user_id: userId,
      _type: "email_verification",
    });
    if (error) throw error;
    const code = data as string;

    await sendEmail(email, "otp", { code, name: fullName });
    return code;
  } catch (error: any) {
    captureWithContext(error, {
      tags: { error_type: "OTPFailure" },
      extra: { email, userId, screen: "Auth" },
    });
    throw new VerificationCodeError(error.message ?? "Failed to send OTP", userId, email);
  }
}

export async function verifyOTP(userId: string, code: string) {
  const { data, error } = await supabase.rpc("verify_verification_code", {
    _user_id: userId,
    _code: code,
  });
  if (error) {
    captureWithContext(error, {
      tags: { error_type: "OTPVerificationFailure" },
      extra: { userId, screen: "Verify" },
    });
    throw new VerificationCodeError("Verification failed. Please try again.", userId);
  }
  if (!data) {
    // Check if there were any codes (expired)
    const { data: existingCodes } = await supabase
      .from("verification_codes")
      .select("id, expires_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(1);

    if (existingCodes && existingCodes.length > 0) {
      const expired = new Date(existingCodes[0].expires_at) < new Date();
      if (expired) {
        throw new OTPExpiredError(userId);
      }
    }
    throw new VerificationCodeError("Invalid verification code. Please check and try again.", userId);
  }
  return true;
}

export async function resendOTP(userId: string, email: string, fullName: string) {
  return generateAndSendOTP(userId, email, fullName);
}
