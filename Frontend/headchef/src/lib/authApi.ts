import type { AppMode } from "./appMode";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  app_mode: AppMode;
  onboarding_completed: boolean;
}

export interface VerifyOtpResponse {
  access_token: string;
  user: AuthUser;
}

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "";
const USE_MOCK = !API_BASE;

export async function requestEmailOtp(payload: {
  email: string;
  name?: string;
  app_mode: AppMode;
}): Promise<{ message: string; expires_in_seconds: number }> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 500));
    return { message: "OTP sent (dev mode: enter any 6 digits)", expires_in_seconds: 300 };
  }

  const res = await fetch(`${API_BASE}/api/v1/auth/otp/request`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || "Could not send verification code.");
  }
  return res.json();
}

export async function verifyEmailOtp(payload: {
  email: string;
  code: string;
  name?: string;
  app_mode: AppMode;
}): Promise<VerifyOtpResponse> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 500));
    if (payload.code.length !== 6) {
      throw new Error("Please enter all 6 digits.");
    }
    const cleanName = payload.name?.trim() || payload.email.split("@")[0];
    window.localStorage.setItem("headchef_draft_name", cleanName);
    return {
      access_token: "mock_jwt_token",
      user: {
        id: "mock-user-1",
        name: cleanName,
        email: payload.email,
        app_mode: payload.app_mode,
        onboarding_completed: false,
      },
    };
  }

  const res = await fetch(`${API_BASE}/api/v1/auth/otp/verify`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || "Invalid or expired code. Try again.");
  }
  return res.json();
}