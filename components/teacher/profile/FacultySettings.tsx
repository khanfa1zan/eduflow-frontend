"use client";

import LoadingButton from "@/components/ui/LoadingButton";
import { useLanguage } from "@/providers/LanguageProvider";

interface FacultySettingsProps {
  onEditProfile: () => void;
  onChangePassword: () => void;
  onSignOut: () => void;
  isSigningOut?: boolean;
}

export default function FacultySettings({
  onEditProfile,
  onChangePassword,
  onSignOut,
  isSigningOut = false,
}: FacultySettingsProps) {
  const { t } = useLanguage();

  return (
    <section className="space-y-4">
      <div className="ui-card rounded-2xl p-5">
        <h2 className="text-base font-bold">
          {t.profilePage.accountSettings}
        </h2>

        <button
          type="button"
          onClick={onEditProfile}
          className="mt-3 flex w-full items-center justify-between border-b border-border/70 py-3 text-start transition hover:text-primary"
        >
          <span className="text-sm font-medium">
            {t.profilePage.editProfileInfo}
          </span>
          <span className="text-text-muted">→</span>
        </button>

        <button
          type="button"
          onClick={onChangePassword}
          className="flex w-full items-center justify-between py-3 text-start transition hover:text-primary"
        >
          <span className="text-sm font-medium">
            {t.profilePage.changePassword}
          </span>
          <span className="text-text-muted">→</span>
        </button>
      </div>

      <LoadingButton
        type="button"
        isLoading={isSigningOut}
        loadingText={t.profilePage.signingOut}
        onClick={onSignOut}
        className="w-full rounded-2xl border border-red-200/80 bg-white/80 py-3 text-sm font-semibold text-red-600 backdrop-blur-md transition hover:bg-red-50 disabled:opacity-60"
      >
        {t.nav.signOut}
      </LoadingButton>
    </section>
  );
}
