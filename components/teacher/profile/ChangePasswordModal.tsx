"use client";

import { useState } from "react";
import { Check, Eye, EyeOff } from "lucide-react";
import LoadingButton from "@/components/ui/LoadingButton";
import { useAppDispatch } from "@/lib/store/hooks";
import { changePassword } from "@/lib/store/features/auth/authThunks";
import { useScrollLock } from "@/hooks/useScrollLock";
import { ModalOverlay, ModalPanel } from "@/components/ui/ModalShell";
import { useLanguage } from "@/providers/LanguageProvider";
import { useToast } from "@/providers/ToastProvider";

interface ChangePasswordModalProps {
  onClose: () => void;
  onChanged: () => void;
}

export default function ChangePasswordModal({
  onClose,
  onChanged,
}: ChangePasswordModalProps) {
  const { t } = useLanguage();
  useScrollLock(true);
  const { showToast } = useToast();
  const dispatch = useAppDispatch();

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");

  const isLengthValid = newPassword.length >= 8 && newPassword.length <= 72;
  const isDifferentFromCurrent =
    newPassword.length > 0 && currentPassword !== newPassword;
  const passwordsMatch =
    confirmPassword.length > 0 && newPassword === confirmPassword;
  const isFormValid =
    currentPassword.length > 0 &&
    isLengthValid &&
    isDifferentFromCurrent &&
    passwordsMatch;

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isSaving) return;
    setError("");

    if (!isLengthValid) {
      setError(t.profilePage.passwordLengthRangeError);
      return;
    }

    if (!passwordsMatch) {
      setError(t.profilePage.passwordsDoNotMatch);
      return;
    }

    if (currentPassword === newPassword) {
      setError(t.profilePage.passwordMustDiffer);
      return;
    }

    setIsSaving(true);

    try {
      await dispatch(
        changePassword({
          currentPassword,
          newPassword,
          confirmPassword,
        }),
      ).unwrap();

      showToast({
        variant: "success",
        title: t.profilePage.passwordChangedSuccess,
        description: t.profilePage.passwordChangedToastDesc,
      });

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      onChanged();
    } catch (err) {
      const message =
        typeof err === "string" ? err : t.profilePage.passwordChangeFailed;
      setError(message);
      showToast({
        variant: "error",
        title: t.profilePage.passwordChangeFailed,
        description: message,
      });
    } finally {
      setIsSaving(false);
    }
  };

  const fields = [
    {
      key: "current",
      label: t.profilePage.currentPasswordLabel,
      placeholder: t.profilePage.currentPasswordPlaceholder,
      value: currentPassword,
      setter: setCurrentPassword,
      visible: showCurrent,
      toggle: () => setShowCurrent((prev) => !prev),
      autoComplete: "current-password",
    },
    {
      key: "new",
      label: t.profilePage.newPasswordLabel,
      placeholder: t.profilePage.newPasswordPlaceholder,
      value: newPassword,
      setter: setNewPassword,
      visible: showNew,
      toggle: () => setShowNew((prev) => !prev),
      autoComplete: "new-password",
    },
    {
      key: "confirm",
      label: t.profilePage.confirmPasswordLabel,
      placeholder: t.profilePage.confirmPasswordPlaceholder,
      value: confirmPassword,
      setter: setConfirmPassword,
      visible: showConfirm,
      toggle: () => setShowConfirm((prev) => !prev),
      autoComplete: "new-password",
    },
  ];

  return (
    <ModalOverlay
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      onBackdropClick={() => !isSaving && onClose()}
    >
      <ModalPanel
        ariaLabel={t.profilePage.changePasswordTitle}
        className="ui-elevated font-body w-full max-w-md rounded-3xl p-6"
      >
        <div className="flex items-center justify-between">
          <h2 className="font-heading text-lg font-semibold text-text-primary">
            {t.profilePage.changePasswordTitle}
          </h2>

          <button
            type="button"
            onClick={onClose}
            disabled={isSaving}
            className="text-xl text-text-muted transition hover:text-text-primary disabled:opacity-50"
            aria-label={t.common.close}
          >
            &times;
          </button>
        </div>

        <p className="mt-1.5 text-[13px] font-normal text-text-muted">
          {t.profilePage.changePasswordDesc}
        </p>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {fields.map((field) => (
            <div key={field.key}>
              <label className="mb-1.5 block text-xs font-medium text-text-secondary">
                {field.label}
              </label>

              <div className="ui-input flex h-11 items-center rounded-lg">
                <input
                  type={field.visible ? "text" : "password"}
                  value={field.value}
                  onChange={(e) => {
                    field.setter(e.target.value);
                    if (error) setError("");
                  }}
                  placeholder={field.placeholder}
                  autoComplete={field.autoComplete}
                  maxLength={field.key === "current" ? undefined : 72}
                  required
                  disabled={isSaving}
                  className="w-full bg-transparent px-3.5 text-sm font-normal outline-none placeholder:text-text-muted/70 disabled:opacity-60"
                />

                <button
                  type="button"
                  onClick={field.toggle}
                  aria-label={
                    field.visible
                      ? t.profilePage.hidePassword
                      : t.profilePage.showPassword
                  }
                  className="me-1.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-text-muted transition hover:bg-surface-muted hover:text-text-primary"
                >
                  {field.visible ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>
          ))}

          <ul className="space-y-1.5 rounded-lg border border-border bg-surface-muted/60 px-3 py-2.5 text-xs font-normal">
            <li
              className={`flex items-center gap-2 ${
                isLengthValid ? "text-primary" : "text-text-muted"
              }`}
            >
              <Check
                size={13}
                className={isLengthValid ? "opacity-100" : "opacity-40"}
              />
              {t.profilePage.passwordRuleHint}
            </li>
            <li
              className={`flex items-center gap-2 ${
                isDifferentFromCurrent ? "text-primary" : "text-text-muted"
              }`}
            >
              <Check
                size={13}
                className={
                  isDifferentFromCurrent ? "opacity-100" : "opacity-40"
                }
              />
              {t.profilePage.passwordMustDiffer}
            </li>
            <li
              className={`flex items-center gap-2 ${
                passwordsMatch ? "text-primary" : "text-text-muted"
              }`}
            >
              <Check
                size={13}
                className={passwordsMatch ? "opacity-100" : "opacity-40"}
              />
              Passwords match
            </li>
          </ul>

          {error && (
            <p
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700"
            >
              {error}
            </p>
          )}

          <div className="flex gap-3 pt-1">
            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              className="flex-1 rounded-xl border border-border py-2.5 text-sm font-medium text-text-primary transition hover:bg-surface-muted disabled:opacity-50"
            >
              {t.common.cancel}
            </button>

            <LoadingButton
              type="submit"
              isLoading={isSaving}
              loadingText={t.profilePage.changingPassword}
              disabled={!isFormValid}
              className="ui-btn-primary flex-1 rounded-xl py-2.5 text-sm font-medium disabled:cursor-not-allowed disabled:opacity-50"
            >
              {t.profilePage.changePasswordTitle}
            </LoadingButton>
          </div>
        </form>
      </ModalPanel>
    </ModalOverlay>
  );
}
