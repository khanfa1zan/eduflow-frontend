"use client";

import type { FormEvent } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { GoogleLogin } from "@react-oauth/google";
import { Eye, EyeOff } from "lucide-react";
import EduFlowBrandMark from "@/components/ui/EduFlowBrandMark";
import LoadingButton from "@/components/ui/LoadingButton";
import { useLanguage } from "@/providers/LanguageProvider";

export interface LoginViewProps {
  email: string;
  password: string;
  showPassword: boolean;
  error?: string | null;
  isLoading: boolean;
  onEmailChange: (value: string) => void;
  onPasswordChange: (value: string) => void;
  onToggleShowPassword: () => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onGoogleSuccess: (credential: string) => void;
}

export default function LoginView({
  email,
  password,
  showPassword,
  error,
  isLoading,
  onEmailChange,
  onPasswordChange,
  onToggleShowPassword,
  onSubmit,
  onGoogleSuccess,
}: LoginViewProps) {
  const { t } = useLanguage();
  const shouldReduceMotion = useReducedMotion();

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
            {t.common.instituteName}
          </h1>
          <p className="mt-1 text-xs text-text-muted">
            {t.common.managementSystem}
          </p>
        </header>

        <section className="ui-elevated rounded-2xl p-6 sm:p-7">
          <div className="mb-5 text-center">
            <h2 className="text-base font-semibold tracking-tight text-text-primary">
              {t.auth.signInTitle}
            </h2>
            <p className="mt-1 text-xs text-text-muted">
              {t.auth.welcomeBack}
            </p>
          </div>

          <div className="flex justify-center">
            <div className={isLoading ? "pointer-events-none opacity-50" : ""}>
              <GoogleLogin
                onSuccess={(response) => {
                  if (response.credential && !isLoading) {
                    onGoogleSuccess(response.credential);
                  }
                }}
                onError={() => {
                  console.error("Google Sign-In failed");
                }}
                theme="outline"
                size="large"
                text="continue_with"
                shape="rectangular"
                width="100%"
              />
            </div>
          </div>

          <div className="my-5 flex items-center gap-3">
            <div className="h-px flex-1 bg-border" />
            <span className="text-[11px] font-medium uppercase tracking-wider text-text-muted">
              {t.auth.orSignInEmail}
            </span>
            <div className="h-px flex-1 bg-border" />
          </div>

          <form onSubmit={onSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="email"
                className="mb-1.5 block text-xs font-medium text-text-secondary"
              >
                {t.auth.emailAddress}
              </label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(event) => onEmailChange(event.target.value)}
                placeholder={t.auth.emailPlaceholder}
                autoComplete="email"
                required
                disabled={isLoading}
                className="ui-input w-full rounded-lg px-3.5 py-2.5 text-sm placeholder:text-text-muted/70 disabled:opacity-60"
              />
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label
                  htmlFor="password"
                  className="text-xs font-medium text-text-secondary"
                >
                  {t.auth.password}
                </label>
                <Link
                  href="/forgot-password"
                  className="text-xs font-medium text-primary transition hover:text-primary-dark hover:underline"
                >
                  {t.auth.forgotPassword}
                </Link>
              </div>

              <div className="ui-input flex items-center rounded-lg">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(event) => onPasswordChange(event.target.value)}
                  placeholder={t.auth.passwordPlaceholder}
                  autoComplete="current-password"
                  required
                  disabled={isLoading}
                  className="w-full bg-transparent px-3.5 py-2.5 text-sm outline-none placeholder:text-text-muted/70 disabled:opacity-60"
                />

                <button
                  type="button"
                  onClick={onToggleShowPassword}
                  aria-label={showPassword ? t.auth.hide : t.auth.show}
                  title={showPassword ? t.auth.hide : t.auth.show}
                  className="me-1.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-text-muted transition hover:bg-surface-muted hover:text-text-primary"
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            {error && (
              <p
                role="alert"
                className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700"
              >
                {error}
              </p>
            )}

            <LoadingButton
              type="submit"
              isLoading={isLoading}
              loadingText={t.auth.signingIn}
              className="ui-btn-primary w-full rounded-lg py-2.5 text-sm font-medium disabled:opacity-60"
            >
              {t.auth.signInButton}
            </LoadingButton>
          </form>

          <p className="mt-5 border-t border-border pt-4 text-center text-xs text-text-muted">
            {t.auth.noAccount}{" "}
            <Link
              href="/register"
              className="font-semibold text-primary transition hover:text-primary-dark hover:underline"
            >
              {t.auth.signUp}
            </Link>
          </p>
        </section>

        <p className="mt-5 text-center text-[11px] text-text-muted">
          Full Stack Java · AI &amp; ML · Data Science · Python · Web Development
        </p>
      </motion.div>
    </main>
  );
}
