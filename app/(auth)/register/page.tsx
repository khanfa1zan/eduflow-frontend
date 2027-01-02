"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { GoogleLogin } from "@react-oauth/google";
import { CheckCircle2, Eye, EyeOff } from "lucide-react";
import EduFlowBrandMark from "@/components/ui/EduFlowBrandMark";
import LoadingButton from "@/components/ui/LoadingButton";
import { apiRequest } from "@/lib/api/api-client";
import { useToast } from "@/providers/ToastProvider";

type RegisterResponse = {
  message: string;
};

const REGISTRATION_SUCCESS_MESSAGE =
  "Your registration request has been submitted successfully. Please wait for Super Admin approval.";

export default function RegisterPage() {
  const { showToast } = useToast();
  const shouldReduceMotion = useReducedMotion();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  function getErrorMessage(err: unknown, fallback: string) {
    const apiError = err as {
      data?: { message?: string };
      message?: string;
    };

    return apiError?.data?.message || apiError?.message || fallback;
  }

  async function handleGoogleSuccess(credential: string) {
    if (isLoading) return;

    setIsLoading(true);
    setError("");
    setSuccess("");

    try {
      await apiRequest<RegisterResponse>("/api/auth/register/google", {
        method: "POST",
        body: JSON.stringify({ idToken: credential }),
      });

      setSuccess(REGISTRATION_SUCCESS_MESSAGE);
      showToast({
        variant: "success",
        title: "Registration Submitted",
        description: REGISTRATION_SUCCESS_MESSAGE,
      });
    } catch (err: unknown) {
      setError(
        getErrorMessage(err, "Google registration failed. Please try again."),
      );
    } finally {
      setIsLoading(false);
    }
  }

  async function handleManualRegistration(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (isLoading) return;

    setIsLoading(true);
    setError("");
    setSuccess("");

    try {
      await apiRequest<RegisterResponse>("/api/auth/register", {
        method: "POST",
        body: JSON.stringify({
          fullName: fullName.trim(),
          email: email.trim(),
          password,
        }),
      });

      setSuccess(REGISTRATION_SUCCESS_MESSAGE);
      showToast({
        variant: "success",
        title: "Registration Submitted",
        description: REGISTRATION_SUCCESS_MESSAGE,
      });
      setFullName("");
      setEmail("");
      setPassword("");
      setShowPassword(false);
    } catch (err: unknown) {
      setError(getErrorMessage(err, "Registration failed. Please try again."));
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center bg-background px-4 py-10">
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
        initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{
          duration: shouldReduceMotion ? 0 : 0.28,
          ease: [0.22, 1, 0.36, 1],
        }}
        className="relative z-10 w-full max-w-[408px]"
      >
        <header className="mb-6 flex flex-col items-center text-center">
          <EduFlowBrandMark size="lg" className="mb-3.5" />
          <h1 className="text-xl font-semibold tracking-tight text-text-primary">
            Create Account
          </h1>
          <p className="mt-1 text-xs text-text-muted">
            EduFlow Institute — Professional Technology Training
          </p>
        </header>

        <section className="ui-elevated rounded-2xl p-6 sm:p-7">
          {success ? (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-5 text-center">
              <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-emerald-100 text-primary">
                <CheckCircle2 size={22} />
              </div>
              <h2 className="text-sm font-semibold text-emerald-950">
                Registration Submitted
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-emerald-800">
                {success}
              </p>
              <Link
                href="/login"
                className="ui-btn-primary mt-5 inline-flex items-center justify-center rounded-lg px-5 py-2 text-xs font-medium"
              >
                Go to Login
              </Link>
            </div>
          ) : (
            <>
              {error && (
                <div
                  role="alert"
                  className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700"
                >
                  {error}
                </div>
              )}

              <div className="flex justify-center">
                <div
                  className={isLoading ? "pointer-events-none opacity-50" : ""}
                >
                  <GoogleLogin
                    onSuccess={(response) => {
                      if (response.credential) {
                        handleGoogleSuccess(response.credential);
                      }
                    }}
                    onError={() => {
                      setError("Google Sign-In failed. Please try again.");
                    }}
                    theme="outline"
                    size="large"
                    text="continue_with"
                    shape="rectangular"
                    width="100%"
                  />
                </div>
              </div>

              <p className="mt-2.5 text-center text-[11px] text-text-muted">
                Register instantly using your Google account.
              </p>

              <div className="my-5 flex items-center gap-3">
                <div className="h-px flex-1 bg-border" />
                <span className="text-[11px] font-medium uppercase tracking-wider text-text-muted">
                  OR REGISTER WITH EMAIL
                </span>
                <div className="h-px flex-1 bg-border" />
              </div>

              <form onSubmit={handleManualRegistration} className="space-y-4">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-text-secondary">
                    Full Name
                  </label>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Enter your full name"
                    maxLength={120}
                    required
                    disabled={isLoading}
                    className="ui-input w-full rounded-lg px-3.5 py-2.5 text-sm placeholder:text-text-muted/70 disabled:opacity-60"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-text-secondary">
                    Email Address
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter your email"
                    maxLength={150}
                    required
                    disabled={isLoading}
                    className="ui-input w-full rounded-lg px-3.5 py-2.5 text-sm placeholder:text-text-muted/70 disabled:opacity-60"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-text-secondary">
                    Password
                  </label>
                  <div className="ui-input relative flex items-center rounded-lg">
                    <input
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Create a password"
                      minLength={8}
                      maxLength={72}
                      required
                      disabled={isLoading}
                      className="w-full bg-transparent py-2.5 pe-11 ps-3.5 text-sm outline-none placeholder:text-text-muted/70 disabled:opacity-60"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={
                        showPassword ? "Hide password" : "Show password"
                      }
                      title={showPassword ? "Hide password" : "Show password"}
                      disabled={isLoading}
                      className="end-1.5 absolute top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-md text-text-muted transition hover:bg-surface-muted hover:text-text-primary disabled:opacity-50"
                    >
                      {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                  <p className="mt-1 text-[11px] text-text-muted">
                    Minimum 8 characters.
                  </p>
                </div>

                <LoadingButton
                  type="submit"
                  isLoading={isLoading}
                  loadingText="Submitting..."
                  className="ui-btn-primary w-full rounded-lg py-2.5 text-sm font-medium disabled:opacity-60"
                >
                  Create Account
                </LoadingButton>
              </form>

              <p className="mt-5 border-t border-border pt-4 text-center text-xs text-text-muted">
                Already have an account?{" "}
                <Link
                  href="/login"
                  className="font-semibold text-primary transition hover:text-primary-dark hover:underline"
                >
                  Login
                </Link>
              </p>
            </>
          )}
        </section>

        <p className="mt-5 text-center text-[11px] text-text-muted">
          Full Stack Java · AI &amp; ML · Data Science · Python · Web Development
        </p>
      </motion.div>
    </main>
  );
}
