"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  Loader2,
  Mail,
  RefreshCw,
  User,
  X,
} from "lucide-react";
import { ApiError, apiFetch, AuthTokens } from "@/lib/api";
import type { AuthUser } from "@/context/AuthContext";

export type AuthTab = "signup" | "login";
type AuthStage = "form" | "otp";

interface AuthModalProps {
  isOpen: boolean;
  initialTab: AuthTab;
  onClose: () => void;
  onAuthenticated: (user: AuthUser, tokens: AuthTokens) => void;
}

const OTP_LENGTH = 6;
const RESEND_SECONDS = 30;

function GoogleIcon() {
  return (
    <svg className="h-5 w-5" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.47a5.54 5.54 0 0 1-2.4 3.63v3h3.88c2.27-2.09 3.54-5.17 3.54-8.87Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.07 7.93-2.9l-3.88-3c-1.07.72-2.45 1.15-4.05 1.15-3.12 0-5.76-2.11-6.7-4.95H1.3v3.09A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.3 14.3a7.2 7.2 0 0 1 0-4.6V6.61H1.3a12 12 0 0 0 0 10.78l4-3.09Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.3 6.61l4 3.09c.94-2.84 3.58-4.95 6.7-4.95Z"
      />
    </svg>
  );
}

export default function AuthModal({
  isOpen,
  initialTab,
  onClose,
  onAuthenticated,
}: AuthModalProps) {
  const router = useRouter();

  const [tab, setTab] = useState<AuthTab>(initialTab);
  const [stage, setStage] = useState<AuthStage>("form");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState<string[]>(Array(OTP_LENGTH).fill(""));
  const [resendTimer, setResendTimer] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const otpRefs = useRef<Array<HTMLInputElement | null>>([]);

  // Sync tab and reset state whenever modal opens
  useEffect(() => {
    if (!isOpen) return;
    setTab(initialTab);
    setStage("form");
    setOtp(Array(OTP_LENGTH).fill(""));
    setError(null);
    setStatusMsg(null);
    setSubmitting(false);
  }, [isOpen, initialTab]);

  // Body scroll lock + Escape key close
  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  // Resend countdown
  useEffect(() => {
    if (resendTimer <= 0) return;
    const id = setInterval(() => setResendTimer((prev) => prev - 1), 1000);
    return () => clearInterval(id);
  }, [resendTimer]);

  if (!isOpen) return null;

  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();

    if (tab === "signup" && cleanName.length < 2) {
      setError("Please enter your name (at least 2 characters).");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError("Please enter a valid email address.");
      return;
    }

    setSubmitting(true);
    try {
      await apiFetch("/auth/otp/request/", {
        method: "POST",
        skipAuth: true,
        body: JSON.stringify({
          email: cleanEmail,
          mode: tab,
          name: cleanName,
        }),
      });

      setStage("otp");
      setResendTimer(RESEND_SECONDS);
      setStatusMsg("Code sent. Check your inbox (or Django terminal in dev).");
      setTimeout(() => otpRefs.current[0]?.focus(), 50);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not send code.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleOtpChange = (index: number, raw: string) => {
    const digit = raw.replace(/\D/g, "").slice(-1);
    const next = [...otp];
    next[index] = digit;
    setOtp(next);
    setError(null);

    if (digit && index < OTP_LENGTH - 1) {
      otpRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (
    index: number,
    e: React.KeyboardEvent<HTMLInputElement>
  ) => {
    if (e.key === "Backspace" && !otp[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
  };

  const handleOtpPaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pasted = e.clipboardData
      .getData("text")
      .replace(/\D/g, "")
      .slice(0, OTP_LENGTH);
    if (!pasted) return;

    const next = Array(OTP_LENGTH).fill("");
    pasted.split("").forEach((char, idx) => {
      next[idx] = char;
    });
    setOtp(next);
    otpRefs.current[Math.min(pasted.length, OTP_LENGTH - 1)]?.focus();
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const code = otp.join("");
    if (code.length !== OTP_LENGTH) {
      setError("Enter all 6 digits from your verification email.");
      return;
    }

    setSubmitting(true);
    try {
      const data = await apiFetch<{
        user: AuthUser;
        tokens: AuthTokens;
        is_new_user: boolean;
      }>("/auth/otp/verify/", {
        method: "POST",
        skipAuth: true,
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          code,
          name: name.trim(),
        }),
      });

      onAuthenticated(data.user, data.tokens);
      onClose();
      router.push(data.user.onboarding_completed ? "/planner" : "/onboarding/setup");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Verification failed.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleResend = async () => {
    if (resendTimer > 0 || submitting) return;
    setError(null);
    setSubmitting(true);
    try {
      await apiFetch("/auth/otp/request/", {
        method: "POST",
        skipAuth: true,
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          mode: tab,
          name: name.trim(),
        }),
      });
      setOtp(Array(OTP_LENGTH).fill(""));
      setResendTimer(RESEND_SECONDS);
      setStatusMsg("A fresh 6-digit code has been sent.");
      otpRefs.current[0]?.focus();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not resend code.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleAuth = () => {
    setError(
      "Google OAuth button is ready — attach Google Identity Services id_token to POST /api/v1/auth/google/."
    );
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/55 p-4 backdrop-blur-xs"
    >
      <section className="hc-card relative w-full max-w-md p-6 sm:p-8">
        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close authentication modal"
          className="absolute top-4 right-4 flex h-9 w-9 items-center justify-center rounded-xl text-ink-secondary transition-colors hover:bg-surface-muted hover:text-ink"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="flex flex-col items-center text-center">
          <div className="mb-4 inline-flex items-center rounded-2xl bg-logo-pill px-3.5 py-1.5 shadow-pill">
            <Image
              src="/logo.png"
              alt="HeadChef"
              width={116}
              height={48}
              priority
              className="h-auto w-26 object-contain"
            />
          </div>

          <h2
            id="auth-modal-title"
            className="hc-heading text-3xl text-ink sm:text-4xl"
          >
            {stage === "otp"
              ? "Verify Your Email"
              : tab === "signup"
                ? "Start Your Meal Plan"
                : "Welcome Back, Chef"}
          </h2>

          <p className="mt-1.5 text-sm font-medium text-ink-secondary">
            {stage === "otp"
              ? `We sent a 6-digit code to ${email.trim().toLowerCase()}`
              : "No passwords to remember — sign in with Google or a quick email code."}
          </p>
        </div>

        {stage === "form" ? (
          <>
            {/* Sign Up / Log In Switcher */}
            <div className="mt-6 grid grid-cols-2 rounded-xl bg-surface-muted p-1">
              <button
                type="button"
                onClick={() => {
                  setTab("signup");
                  setError(null);
                }}
                className={`rounded-lg py-2 text-xs font-extrabold transition-all sm:text-sm ${
                  tab === "signup"
                    ? "bg-surface text-ink shadow-sm"
                    : "text-ink-secondary hover:text-ink"
                }`}
              >
                Create Account
              </button>
              <button
                type="button"
                onClick={() => {
                  setTab("login");
                  setError(null);
                }}
                className={`rounded-lg py-2 text-xs font-extrabold transition-all sm:text-sm ${
                  tab === "login"
                    ? "bg-surface text-ink shadow-sm"
                    : "text-ink-secondary hover:text-ink"
                }`}
              >
                Log In
              </button>
            </div>

            {/* Google OAuth Button */}
            <button
              type="button"
              onClick={handleGoogleAuth}
              className="mt-5 flex w-full items-center justify-center gap-3 rounded-[var(--radius-button)] border border-border-strong bg-surface-elevated px-4 py-3 text-sm font-bold text-ink transition-colors hover:bg-surface-muted"
            >
              <GoogleIcon />
              Continue with Google
            </button>

            <div className="my-5 flex items-center gap-3">
              <div className="h-px flex-1 bg-border" />
              <span className="text-[11px] font-extrabold tracking-wider uppercase text-ink-muted">
                or continue with email
              </span>
              <div className="h-px flex-1 bg-border" />
            </div>

            {/* Name + Email Form */}
            <form onSubmit={handleRequestOtp} className="space-y-4">
              {tab === "signup" && (
                <div>
                  <label
                    htmlFor="auth-modal-name"
                    className="mb-1.5 block text-xs font-bold uppercase text-ink-secondary"
                  >
                    Full Name
                  </label>
                  <div className="relative">
                    <User className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-ink-muted" />
                    <input
                      id="auth-modal-name"
                      type="text"
                      autoComplete="name"
                      placeholder="Your name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full rounded-xl border border-border bg-surface-muted/60 py-3 pr-4 pl-10 text-sm font-semibold text-ink placeholder:text-ink-muted focus:border-brand focus:bg-surface focus:outline-none"
                    />
                  </div>
                </div>
              )}

              <div>
                <label
                  htmlFor="auth-modal-email"
                  className="mb-1.5 block text-xs font-bold uppercase text-ink-secondary"
                >
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-ink-muted" />
                  <input
                    id="auth-modal-email"
                    type="email"
                    autoComplete="email"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full rounded-xl border border-border bg-surface-muted/60 py-3 pr-4 pl-10 text-sm font-semibold text-ink placeholder:text-ink-muted focus:border-brand focus:bg-surface focus:outline-none"
                  />
                </div>
              </div>

              {error && (
                <p className="rounded-xl bg-status-overflow-soft px-3.5 py-2.5 text-xs font-bold text-status-overflow">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="hc-btn-primary flex w-full items-center justify-center gap-2 px-5 py-3.5 text-sm disabled:opacity-60"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Sending code...
                  </>
                ) : (
                  <>
                    Send 6-Digit Code
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </form>
          </>
        ) : (
          /* Stage 2: 6-Digit OTP Verification */
          <form onSubmit={handleVerifyOtp} className="mt-6 space-y-5">
            {statusMsg && (
              <p className="flex items-center justify-center gap-1.5 rounded-xl bg-status-safe-soft px-3.5 py-2 text-xs font-bold text-status-safe">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                {statusMsg}
              </p>
            )}

            <div className="grid grid-cols-6 gap-2">
              {otp.map((digit, index) => (
                <input
                  key={index}
                  ref={(el) => {
                    otpRefs.current[index] = el;
                  }}
                  type="text"
                  inputMode="numeric"
                  autoComplete={index === 0 ? "one-time-code" : "off"}
                  maxLength={1}
                  aria-label={`Verification digit ${index + 1}`}
                  value={digit}
                  onChange={(e) => handleOtpChange(index, e.target.value)}
                  onKeyDown={(e) => handleOtpKeyDown(index, e)}
                  onPaste={index === 0 ? handleOtpPaste : undefined}
                  className="hc-nums h-12 w-full rounded-xl border border-border-strong bg-surface-muted/60 text-center font-mono text-lg font-bold text-ink focus:border-brand focus:bg-surface focus:outline-none sm:h-14 sm:text-xl"
                />
              ))}
            </div>

            {error && (
              <p className="rounded-xl bg-status-overflow-soft px-3.5 py-2.5 text-center text-xs font-bold text-status-overflow">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="hc-btn-primary flex w-full items-center justify-center gap-2 px-5 py-3.5 text-sm disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Verifying...
                </>
              ) : (
                <>
                  Verify &amp; Continue
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>

            <div className="flex items-center justify-between pt-1 text-xs font-bold">
              <button
                type="button"
                onClick={() => {
                  setStage("form");
                  setOtp(Array(OTP_LENGTH).fill(""));
                  setError(null);
                }}
                className="text-ink-secondary hover:text-ink"
              >
                Change email
              </button>

              <button
                type="button"
                disabled={resendTimer > 0 || submitting}
                onClick={handleResend}
                className="hc-nums inline-flex items-center gap-1 text-brand disabled:text-ink-muted"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                {resendTimer > 0 ? `Resend in ${resendTimer}s` : "Resend code"}
              </button>
            </div>
          </form>
        )}
      </section>
    </div>
  );
}