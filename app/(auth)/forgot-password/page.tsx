"use client";

import {
  useEffect,
  useRef,
  useState,
  type ClipboardEvent,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Mail,
  ShieldCheck,
} from "lucide-react";
import {
  forgotPassword,
  resetPassword,
  verifyResetOtp,
} from "@/lib/store/features/auth/authThunks";
import { useAppDispatch } from "@/lib/store/hooks";
import EduFlowBrandMark from "@/components/ui/EduFlowBrandMark";
import LoadingButton from "@/components/ui/LoadingButton";
import { EDUFLOW_EASE } from "@/lib/motion/variants";

type ResetStep = "email" | "otp" | "password" | "success";

const OTP_LENGTH = 6;
const RESEND_COOLDOWN_SECONDS = 60;
const GENERIC_OTP_SENT_MESSAGE =
  "If an account is registered with this email address, a 6-digit verification code has been sent.";

function isOtpRelatedError(message: string): boolean {
  const lower = message.toLowerCase();
  return (
    lower.includes("otp") ||
    lower.includes("code") ||
    lower.includes("expired") ||
    lower.includes("invalid") ||
    lower.includes("verified")
  );
}

export default function ForgotPasswordPage() {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const shouldReduceMotion = useReducedMotion();

  const [step, setStep] = useState<ResetStep>("email");
  const [email, setEmail] = useState("");
  const [otpDigits, setOtpDigits] = useState<string[]>(
    Array.from({ length: OTP_LENGTH }, () => ""),
  );
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [error, setError] = useState("");
  const [infoMessage, setInfoMessage] = useState("");
  const [verifiedEmail, setVerifiedEmail] = useState<string | null>(null);
  const [verifiedOtp, setVerifiedOtp] = useState<string | null>(null);
  const [verificationSuccessMessage, setVerificationSuccessMessage] =
    useState("");

  const otpInputRefs = useRef<Array<HTMLInputElement | null>>([]);
  const redirectTimerRef = useRef<number | null>(null);

  const otpValue = otpDigits.join("");
  const trimmedEmail = email.trim();
  const isOtpComplete = /^\d{6}$/.test(otpValue);
  const isOtpVerified =
    isOtpComplete &&
    verifiedEmail !== null &&
    verifiedOtp !== null &&
    verifiedEmail === trimmedEmail &&
    verifiedOtp === otpValue;
  const isLengthValid = newPassword.length >= 8 && newPassword.length <= 72;
  const isPasswordMatch =
    confirmPassword.length > 0 && newPassword === confirmPassword;

  function clearOtpVerification() {
    setVerifiedEmail(null);
    setVerifiedOtp(null);
    setVerificationSuccessMessage("");
  }

  // Countdown timer for Resend OTP cooldown
  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setInterval(() => {
      setCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldown]);

  // Focus first OTP box when entering OTP step
  useEffect(() => {
    if (step !== "otp") return;
    const timer = window.setTimeout(() => {
      otpInputRefs.current[0]?.focus();
    }, 160);
    return () => window.clearTimeout(timer);
  }, [step]);

  // Clear redirect timer on unmount
  useEffect(() => {
    return () => {
      if (redirectTimerRef.current !== null) {
        window.clearTimeout(redirectTimerRef.current);
      }
    };
  }, []);

  async function requestOtp(isResend: boolean) {
    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setError("Please enter a valid email address.");
      return;
    }

    if (isResend) {
      setResending(true);
    } else {
      setLoading(true);
    }
    setError("");
    clearOtpVerification();

    try {
      await dispatch(forgotPassword({ email: trimmedEmail })).unwrap();
      // Keep the confirmation message non-enumerating so account existence is never exposed.
      setInfoMessage(GENERIC_OTP_SENT_MESSAGE);
      setCooldown(RESEND_COOLDOWN_SECONDS);
      setOtpDigits(Array.from({ length: OTP_LENGTH }, () => ""));
      setStep("otp");
    } catch (err) {
      const msg = typeof err === "string" ? err : String(err);
      setError(
        msg || "Unable to send verification code right now. Please try again.",
      );
    } finally {
      if (isResend) {
        setResending(false);
      } else {
        setLoading(false);
      }
    }
  }

  async function handleSendOtp(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading || resending) return;
    await requestOtp(false);
  }

  async function handleResendOtp() {
    if (cooldown > 0 || loading || resending) return;
    await requestOtp(true);
  }

  function handleOtpChange(index: number, rawValue: string) {
    const digitsOnly = rawValue.replace(/\D/g, "");
    setError("");
    clearOtpVerification();

    if (!digitsOnly) {
      setOtpDigits((prev) => {
        const next = [...prev];
        next[index] = "";
        return next;
      });
      return;
    }

    // Handle multi-digit input (e.g., autofill / paste via change event)
    if (digitsOnly.length > 1) {
      const pasted = digitsOnly.slice(0, OTP_LENGTH).split("");
      setOtpDigits((prev) => {
        const next = [...prev];
        pasted.forEach((digit, offset) => {
          if (index + offset < OTP_LENGTH) {
            next[index + offset] = digit;
          }
        });
        return next;
      });
      const focusIdx = Math.min(index + pasted.length, OTP_LENGTH - 1);
      otpInputRefs.current[focusIdx]?.focus();
      return;
    }

    setOtpDigits((prev) => {
      const next = [...prev];
      next[index] = digitsOnly;
      return next;
    });

    if (index < OTP_LENGTH - 1) {
      otpInputRefs.current[index + 1]?.focus();
    }
  }

  function handleOtpKeyDown(
    index: number,
    event: KeyboardEvent<HTMLInputElement>,
  ) {
    if (event.key === "Backspace") {
      if (!otpDigits[index] && index > 0) {
        event.preventDefault();
        clearOtpVerification();
        otpInputRefs.current[index - 1]?.focus();
        setOtpDigits((prev) => {
          const next = [...prev];
          next[index - 1] = "";
          return next;
        });
      }
    } else if (event.key === "ArrowLeft" && index > 0) {
      event.preventDefault();
      otpInputRefs.current[index - 1]?.focus();
    } else if (event.key === "ArrowRight" && index < OTP_LENGTH - 1) {
      event.preventDefault();
      otpInputRefs.current[index + 1]?.focus();
    }
  }

  function handleOtpPaste(event: ClipboardEvent<HTMLInputElement>) {
    const pasted = event.clipboardData
      .getData("text")
      .replace(/\D/g, "")
      .slice(0, OTP_LENGTH);
    if (!pasted) return;
    event.preventDefault();
    setError("");
    clearOtpVerification();
    const chars = pasted.split("");
    setOtpDigits(
      Array.from({ length: OTP_LENGTH }, (_, idx) => chars[idx] ?? ""),
    );
    const focusIdx = Math.min(chars.length, OTP_LENGTH - 1);
    otpInputRefs.current[focusIdx]?.focus();
  }

  async function handleVerifyOtpStep(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading || resending) return;

    if (!trimmedEmail) {
      clearOtpVerification();
      setStep("email");
      setError("Please enter a valid email address.");
      return;
    }

    if (!isOtpComplete) {
      clearOtpVerification();
      setError("Please enter the complete 6-digit verification code.");
      return;
    }

    setLoading(true);
    setError("");
    clearOtpVerification();

    try {
      const responseMessage = await dispatch(
        verifyResetOtp({
          email: trimmedEmail,
          otp: otpValue,
        }),
      ).unwrap();

      setVerifiedEmail(trimmedEmail);
      setVerifiedOtp(otpValue);
      setVerificationSuccessMessage(
        responseMessage || "OTP verified. You may now reset your password.",
      );
      setStep("password");
    } catch (err) {
      const msg = typeof err === "string" ? err : String(err);
      clearOtpVerification();
      setError(msg || "Invalid or expired OTP.");
    } finally {
      setLoading(false);
    }
  }

  async function handleResetPassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;
    setError("");

    if (!isOtpComplete) {
      clearOtpVerification();
      setStep("otp");
      setError("Please enter the complete 6-digit verification code.");
      return;
    }

    if (!isOtpVerified || verifiedEmail === null || verifiedOtp === null) {
      setStep("otp");
      setError(
        "OTP not verified. Please verify your OTP before resetting your password.",
      );
      return;
    }

    if (!isLengthValid) {
      setError("New password must be between 8 and 72 characters long.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      await dispatch(
        resetPassword({
          email: verifiedEmail,
          otp: verifiedOtp,
          newPassword,
        }),
      ).unwrap();

      // Clear all sensitive state immediately
      clearOtpVerification();
      setOtpDigits(Array.from({ length: OTP_LENGTH }, () => ""));
      setNewPassword("");
      setConfirmPassword("");
      setEmail("");
      setInfoMessage("");
      setStep("success");

      redirectTimerRef.current = window.setTimeout(() => {
        router.replace("/login");
      }, 2200);
    } catch (err) {
      const msg = typeof err === "string" ? err : String(err);
      const displayError =
        msg || "Unable to reset password. Please check your details.";
      setError(displayError);
      if (isOtpRelatedError(displayError)) {
        clearOtpVerification();
        setStep("otp");
      }
    } finally {
      setLoading(false);
    }
  }

  const stepMeta: Array<{
    id: Exclude<ResetStep, "success">;
    label: string;
    icon: typeof Mail;
  }> = [
    { id: "email", label: "Email", icon: Mail },
    { id: "otp", label: "Verify", icon: ShieldCheck },
    { id: "password", label: "Password", icon: KeyRound },
  ];

  const activeStepIndex =
    step === "email" ? 0 : step === "otp" ? 1 : step === "password" ? 2 : 3;

  const stepTransition = shouldReduceMotion
    ? { duration: 0 }
    : { duration: 0.24, ease: EDUFLOW_EASE };

  return (
    <main className="font-body relative flex min-h-screen items-center justify-center bg-background px-4 py-10">
      <div
        aria-hidden="true"
        className="ui-auth-grid pointer-events-none fixed inset-0"
        style={{
          maskImage:
            "radial-gradient(ellipse 68% 58% at 50% 42%, #000 15%, transparent 80%)",
          WebkitMaskImage:
            "radial-gradient(ellipse 68% 58% at 50% 42%, #000 15%, transparent 80%)",
        }}
      />

      <motion.div
        initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{
          duration: shouldReduceMotion ? 0 : 0.3,
          ease: EDUFLOW_EASE,
        }}
        className="relative z-10 w-full max-w-[432px]"
      >
        <header className="mb-6 flex flex-col items-center text-center">
          <Link
            href="/login"
            aria-label="Back to EduFlow sign in"
            className="mb-3.5 transition hover:opacity-85"
          >
            <EduFlowBrandMark size="lg" />
          </Link>
          <h1 className="font-heading text-xl font-semibold tracking-tight text-text-primary">
            EduFlow Institute
          </h1>
          <p className="mt-1 text-xs font-normal text-text-muted">
            Professional Technology Training Institute
          </p>
        </header>

        <section className="ui-elevated overflow-hidden rounded-2xl p-6 sm:p-7">
          {step !== "success" && (
            <nav aria-label="Password reset progress" className="mb-6">
              <ol className="flex items-center justify-between gap-2">
                {stepMeta.map((item, idx) => {
                  const Icon = item.icon;
                  const isCompleted = idx < activeStepIndex;
                  const isActive = idx === activeStepIndex;

                  return (
                    <li
                      key={item.id}
                      className="flex flex-1 items-center gap-2 last:flex-none"
                    >
                      <div className="flex flex-col items-center gap-1">
                        <span
                          className={`flex h-8 w-8 items-center justify-center rounded-full border text-xs font-medium transition-colors ${
                            isCompleted
                              ? "border-primary bg-primary text-white"
                              : isActive
                                ? "border-primary bg-primary/10 text-primary"
                                : "border-border bg-surface-muted text-text-muted"
                          }`}
                        >
                          {isCompleted ? (
                            <Check size={14} strokeWidth={2.5} />
                          ) : (
                            <Icon size={14} />
                          )}
                        </span>
                        <span
                          className={`text-[11px] font-medium ${
                            isActive || isCompleted
                              ? "text-text-primary"
                              : "text-text-muted"
                          }`}
                        >
                          {item.label}
                        </span>
                      </div>
                      {idx < stepMeta.length - 1 && (
                        <div
                          aria-hidden="true"
                          className={`mb-4 h-px flex-1 transition-colors ${
                            idx < activeStepIndex ? "bg-primary" : "bg-border"
                          }`}
                        />
                      )}
                    </li>
                  );
                })}
              </ol>
            </nav>
          )}

          <AnimatePresence mode="wait" initial={false}>
            {step === "email" && (
              <motion.div
                key="step-email"
                initial={
                  shouldReduceMotion ? { opacity: 1 } : { opacity: 0, x: 10 }
                }
                animate={{ opacity: 1, x: 0 }}
                exit={
                  shouldReduceMotion ? { opacity: 0 } : { opacity: 0, x: -10 }
                }
                transition={stepTransition}
              >
                <h2 className="font-heading text-center text-lg font-semibold tracking-tight text-text-primary">
                  Forgot Password?
                </h2>
                <p className="mt-1.5 text-center text-[13px] font-normal leading-relaxed text-text-muted">
                  Enter your email address and we&apos;ll send a 6-digit
                  verification code to reset your password.
                </p>

                <form onSubmit={handleSendOtp} className="mt-5 space-y-4">
                  <div>
                    <label
                      htmlFor="reset-email"
                      className="mb-1.5 block text-xs font-medium text-text-secondary"
                    >
                      Email Address
                    </label>
                    <input
                      id="reset-email"
                      type="email"
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        clearOtpVerification();
                        if (error) setError("");
                      }}
                      placeholder="you@example.com"
                      autoComplete="email"
                      required
                      disabled={loading}
                      className="ui-input h-11 w-full rounded-lg px-3.5 text-sm font-normal placeholder:text-text-muted/70 disabled:opacity-60"
                    />
                  </div>

                  {error && (
                    <motion.p
                      role="alert"
                      initial={{ opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700"
                    >
                      {error}
                    </motion.p>
                  )}

                  <LoadingButton
                    type="submit"
                    isLoading={loading}
                    loadingText="Sending OTP..."
                    className="ui-btn-primary h-11 w-full rounded-lg text-sm font-medium disabled:opacity-60"
                  >
                    Send OTP
                  </LoadingButton>
                </form>
              </motion.div>
            )}

            {step === "otp" && (
              <motion.div
                key="step-otp"
                initial={
                  shouldReduceMotion ? { opacity: 1 } : { opacity: 0, x: 10 }
                }
                animate={{ opacity: 1, x: 0 }}
                exit={
                  shouldReduceMotion ? { opacity: 0 } : { opacity: 0, x: -10 }
                }
                transition={stepTransition}
              >
                <h2 className="font-heading text-center text-lg font-semibold tracking-tight text-text-primary">
                  Verify Code
                </h2>
                <p className="mt-1.5 text-center text-[13px] font-normal leading-relaxed text-text-muted">
                  Enter the 6-digit OTP sent to{" "}
                  <span className="font-medium text-text-primary">
                    {email.trim()}
                  </span>
                  .
                </p>

                {infoMessage && (
                  <p className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-normal leading-relaxed text-emerald-800">
                    {infoMessage} Check your spam folder if you don&apos;t see
                    it, and note that the code expires shortly.
                  </p>
                )}

                <form onSubmit={handleVerifyOtpStep} className="mt-5 space-y-4">
                  <div>
                    <label className="mb-2 block text-center text-xs font-medium text-text-secondary">
                      6-Digit Verification Code
                    </label>
                    <div
                      dir="ltr"
                      className="flex items-center justify-center gap-2 sm:gap-2.5"
                    >
                      {otpDigits.map((digit, index) => (
                        <input
                          key={index}
                          ref={(el) => {
                            otpInputRefs.current[index] = el;
                          }}
                          type="text"
                          inputMode="numeric"
                          autoComplete={index === 0 ? "one-time-code" : "off"}
                          maxLength={OTP_LENGTH}
                          value={digit}
                          onChange={(e) =>
                            handleOtpChange(index, e.target.value)
                          }
                          onKeyDown={(e) => handleOtpKeyDown(index, e)}
                          onPaste={handleOtpPaste}
                          aria-label={`OTP digit ${index + 1}`}
                          disabled={loading || resending}
                          className="ui-input h-12 w-11 rounded-lg text-center text-lg font-semibold tabular-nums text-text-primary disabled:opacity-60 sm:w-12"
                        />
                      ))}
                    </div>
                  </div>

                  {error && (
                    <motion.p
                      role="alert"
                      initial={{ opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700"
                    >
                      {error}
                    </motion.p>
                  )}

                  <LoadingButton
                    type="submit"
                    disabled={!isOtpComplete || resending}
                    isLoading={loading}
                    loadingText="Verifying OTP..."
                    className="ui-btn-primary h-11 w-full rounded-lg text-sm font-medium disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Verify OTP
                  </LoadingButton>
                </form>

                <div className="mt-4 flex flex-col items-center gap-2 text-xs">
                  <button
                    type="button"
                    onClick={handleResendOtp}
                    disabled={cooldown > 0 || resending || loading}
                    className="font-medium text-primary transition hover:text-primary-dark hover:underline disabled:cursor-not-allowed disabled:text-text-muted disabled:no-underline"
                  >
                    {resending
                      ? "Resending OTP..."
                      : cooldown > 0
                        ? `Resend OTP in ${cooldown}s`
                        : "Resend OTP"}
                  </button>

                  <button
                    type="button"
                    disabled={loading || resending}
                    onClick={() => {
                      clearOtpVerification();
                      setStep("email");
                      setError("");
                      setInfoMessage("");
                      setOtpDigits(
                        Array.from({ length: OTP_LENGTH }, () => ""),
                      );
                    }}
                    className="inline-flex items-center gap-1 font-normal text-text-muted transition hover:text-text-primary disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <ArrowLeft size={13} />
                    Change email address
                  </button>
                </div>
              </motion.div>
            )}

            {step === "password" && (
              <motion.div
                key="step-password"
                initial={
                  shouldReduceMotion ? { opacity: 1 } : { opacity: 0, x: 10 }
                }
                animate={{ opacity: 1, x: 0 }}
                exit={
                  shouldReduceMotion ? { opacity: 0 } : { opacity: 0, x: -10 }
                }
                transition={stepTransition}
              >
                <h2 className="font-heading text-center text-lg font-semibold tracking-tight text-text-primary">
                  Set New Password
                </h2>
                <p className="mt-1.5 text-center text-[13px] font-normal leading-relaxed text-text-muted">
                  Choose a strong new password for your EduFlow account.
                </p>

                {verificationSuccessMessage && (
                  <p
                    role="status"
                    className="mt-4 flex items-center justify-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800"
                  >
                    <CheckCircle2 size={14} className="shrink-0 text-primary" />
                    {verificationSuccessMessage}
                  </p>
                )}

                <form onSubmit={handleResetPassword} className="mt-5 space-y-4">
                  <div>
                    <label
                      htmlFor="new-password"
                      className="mb-1.5 block text-xs font-medium text-text-secondary"
                    >
                      New Password
                    </label>
                    <div className="ui-input flex h-11 items-center rounded-lg">
                      <input
                        id="new-password"
                        type={showNewPassword ? "text" : "password"}
                        value={newPassword}
                        onChange={(e) => {
                          setNewPassword(e.target.value);
                          if (error) setError("");
                        }}
                        minLength={8}
                        maxLength={72}
                        autoComplete="new-password"
                        placeholder="Enter new password"
                        required
                        disabled={loading}
                        className="w-full bg-transparent px-3.5 text-sm font-normal outline-none placeholder:text-text-muted/70 disabled:opacity-60"
                      />
                      <button
                        type="button"
                        onClick={() => setShowNewPassword((prev) => !prev)}
                        aria-label={
                          showNewPassword ? "Hide password" : "Show password"
                        }
                        className="me-1.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-text-muted transition hover:bg-surface-muted hover:text-text-primary"
                      >
                        {showNewPassword ? (
                          <EyeOff size={16} />
                        ) : (
                          <Eye size={16} />
                        )}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="confirm-new-password"
                      className="mb-1.5 block text-xs font-medium text-text-secondary"
                    >
                      Confirm New Password
                    </label>
                    <div className="ui-input flex h-11 items-center rounded-lg">
                      <input
                        id="confirm-new-password"
                        type={showConfirmPassword ? "text" : "password"}
                        value={confirmPassword}
                        onChange={(e) => {
                          setConfirmPassword(e.target.value);
                          if (error) setError("");
                        }}
                        minLength={8}
                        maxLength={72}
                        autoComplete="new-password"
                        placeholder="Re-enter new password"
                        required
                        disabled={loading}
                        className="w-full bg-transparent px-3.5 text-sm font-normal outline-none placeholder:text-text-muted/70 disabled:opacity-60"
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword((prev) => !prev)}
                        aria-label={
                          showConfirmPassword
                            ? "Hide confirm password"
                            : "Show confirm password"
                        }
                        className="me-1.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-text-muted transition hover:bg-surface-muted hover:text-text-primary"
                      >
                        {showConfirmPassword ? (
                          <EyeOff size={16} />
                        ) : (
                          <Eye size={16} />
                        )}
                      </button>
                    </div>
                  </div>

                  <ul className="space-y-1.5 rounded-lg border border-border bg-surface-muted/60 px-3 py-2.5 text-xs">
                    <li
                      className={`flex items-center gap-2 ${
                        isLengthValid ? "text-primary" : "text-text-muted"
                      }`}
                    >
                      <Check
                        size={13}
                        className={isLengthValid ? "opacity-100" : "opacity-40"}
                      />
                      Between 8 and 72 characters long
                    </li>
                    <li
                      className={`flex items-center gap-2 ${
                        isPasswordMatch ? "text-primary" : "text-text-muted"
                      }`}
                    >
                      <Check
                        size={13}
                        className={
                          isPasswordMatch ? "opacity-100" : "opacity-40"
                        }
                      />
                      Passwords match
                    </li>
                  </ul>

                  {error && (
                    <motion.p
                      role="alert"
                      initial={{ opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700"
                    >
                      {error}
                    </motion.p>
                  )}

                  <LoadingButton
                    type="submit"
                    isLoading={loading}
                    loadingText="Resetting password..."
                    disabled={!isOtpVerified || !isLengthValid || !isPasswordMatch}
                    className="ui-btn-primary h-11 w-full rounded-lg text-sm font-medium disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Reset Password
                  </LoadingButton>

                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => {
                      setStep("otp");
                      setError("");
                    }}
                    className="flex w-full items-center justify-center gap-1 pt-1 text-xs font-normal text-text-muted transition hover:text-text-primary disabled:opacity-50"
                  >
                    <ArrowLeft size={13} />
                    Back to OTP verification
                  </button>
                </form>
              </motion.div>
            )}

            {step === "success" && (
              <motion.div
                key="step-success"
                initial={
                  shouldReduceMotion
                    ? { opacity: 1 }
                    : { opacity: 0, scale: 0.96 }
                }
                animate={{ opacity: 1, scale: 1 }}
                transition={stepTransition}
                className="py-3 text-center"
              >
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-primary">
                  <CheckCircle2 size={28} strokeWidth={2} />
                </div>
                <h2 className="font-heading mt-4 text-lg font-semibold text-text-primary">
                  Password Reset Successful
                </h2>
                <p className="mt-1.5 text-[13px] font-normal leading-relaxed text-text-muted">
                  Your password has been updated. Redirecting you to sign in...
                </p>
                <Link
                  href="/login"
                  className="ui-btn-primary mt-5 inline-flex h-10 w-full items-center justify-center rounded-lg text-sm font-medium"
                >
                  Continue to Sign In
                </Link>
              </motion.div>
            )}
          </AnimatePresence>

          {step !== "success" && (
            <p className="mt-5 border-t border-border pt-4 text-center text-xs font-normal text-text-muted">
              Remember your password?{" "}
              <Link
                href="/login"
                className="font-medium text-primary transition hover:text-primary-dark hover:underline"
              >
                Sign in
              </Link>
            </p>
          )}
        </section>
      </motion.div>
    </main>
  );
}
