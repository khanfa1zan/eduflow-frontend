"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence } from "framer-motion";
import Link from "next/link";
import {
  Bell,
  UserRound,
  ChevronDown,
  Settings,
  LockKeyhole,
  LogOut,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useAppDispatch } from "@/lib/store/hooks";
import { logoutUser } from "@/lib/store/features/auth/authThunks";
import EditProfileModal from "@/components/teacher/profile/EditProfileModal";
import ChangePasswordModal from "@/components/teacher/profile/ChangePasswordModal";
import EduFlowBrandMark from "@/components/ui/EduFlowBrandMark";
import { apiRequest } from "@/lib/api/api-client";
import { useLanguage } from "@/providers/LanguageProvider";

interface UserProfile {
  id: number;
  fullName: string;
  email: string;
  role: string;
}

interface RegistrationRequest {
  id: number;
  fullName: string;
  email: string;
  createdAt: string;
}

export default function SuperAdminNavbar() {
  const { t } = useLanguage();
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const profileRef = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const dispatch = useAppDispatch();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isEditProfileOpen, setIsEditProfileOpen] = useState(false);
  const [isChangePasswordOpen, setIsChangePasswordOpen] = useState(false);
  const [isLoadingProfile, setIsLoadingProfile] = useState(false);
  const [pendingRequestsCount, setPendingRequestsCount] = useState(0);

  // Fetch pending registration requests count & prefetch requests route
  useEffect(() => {
    router.prefetch("/super-admin/registration-requests");

    async function fetchPendingRequests() {
      try {
        const data = await apiRequest<RegistrationRequest[]>(
          "/api/super-admin/registration-requests",
        );
        setPendingRequestsCount(data.length);
      } catch (err) {
        console.error("Failed to fetch registration requests:", err);
      }
    }

    fetchPendingRequests();

    const handleCountUpdate = (event: Event) => {
      const customEvent = event as CustomEvent<{ count: number }>;
      if (typeof customEvent.detail?.count === "number") {
        setPendingRequestsCount(customEvent.detail.count);
      } else {
        void fetchPendingRequests();
      }
    };

    window.addEventListener(
      "eduflow:registration-requests-updated",
      handleCountUpdate,
    );

    // Poll for updates every 30 seconds
    const interval = setInterval(fetchPendingRequests, 30000);

    return () => {
      clearInterval(interval);
      window.removeEventListener(
        "eduflow:registration-requests-updated",
        handleCountUpdate,
      );
    };
  }, [router]);

  const handleEditProfile = async () => {
    setIsProfileOpen(false);
    setIsLoadingProfile(true);

    try {
      const response = await apiRequest<UserProfile>("/api/users/me");
      setProfile(response);
      setIsEditProfileOpen(true);
    } catch (err) {
      window.alert(
        err instanceof Error ? err.message : t.profilePage.failedToLoadProfile,
      );
    } finally {
      setIsLoadingProfile(false);
    }
  };

  const handleSignOut = async () => {
    setIsProfileOpen(false);

    await dispatch(logoutUser());

    router.replace("/login");
  };

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        profileRef.current &&
        !profileRef.current.contains(event.target as Node)
      ) {
        setIsProfileOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  return (
    <>
      <header className="ui-header sticky top-0 z-50">
        <div className="fix flex h-14 items-center justify-between gap-3 sm:h-16">
          {/* Brand */}
          <Link
            href="/super-admin"
            aria-label="Go to Overview"
            className="flex min-w-0 items-center gap-2.5 rounded-lg transition hover:opacity-85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
          >
            <EduFlowBrandMark size="sm" />

            <div className="min-w-0 leading-tight">
              <h1 className="truncate text-sm font-semibold tracking-tight text-text-primary">
                {t.common.instituteName}
              </h1>
              <p className="hidden truncate text-[11px] text-text-muted sm:block">
                {t.common.managementSystem}
              </p>
            </div>
          </Link>

          {/* Actions */}
          <div className="flex shrink-0 items-center gap-2">
            <Link
              href="/super-admin/registration-requests"
              prefetch
              aria-label={t.nav.registrationRequests}
              className="relative flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-surface text-text-secondary transition hover:border-[#c2d4cb] hover:bg-surface-muted hover:text-text-primary"
            >
              <Bell size={17} strokeWidth={1.9} />
              {pendingRequestsCount > 0 && (
                <span className="absolute -end-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-600 px-1 text-[9px] font-bold text-white ring-2 ring-white">
                  {pendingRequestsCount > 99 ? "99+" : pendingRequestsCount}
                </span>
              )}
            </Link>

            <div className="relative" ref={profileRef}>
              <button
                type="button"
                onClick={() => setIsProfileOpen((prev) => !prev)}
                aria-expanded={isProfileOpen}
                aria-label="Open profile menu"
                className="flex h-9 items-center gap-1.5 rounded-lg border border-border bg-surface px-1.5 pe-2 transition hover:border-[#c2d4cb] hover:bg-surface-muted"
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-white">
                  <UserRound size={14} />
                </span>

                <ChevronDown
                  size={14}
                  className={`hidden text-text-muted transition-transform sm:block ${
                    isProfileOpen ? "rotate-180 text-text-primary" : ""
                  }`}
                />
              </button>

              {isProfileOpen && (
                <div className="ui-elevated absolute end-0 top-11 z-50 w-52 overflow-hidden rounded-xl p-1.5 text-start">
                  <p className="px-2.5 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-text-muted">
                    {t.nav.myAccount}
                  </p>

                  <button
                    type="button"
                    onClick={handleEditProfile}
                    disabled={isLoadingProfile}
                    className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-start text-sm text-text-primary transition hover:bg-surface-muted disabled:opacity-50"
                  >
                    <Settings size={15} className="text-text-muted" />
                    {isLoadingProfile ? t.common.loading : t.nav.editProfile}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setIsProfileOpen(false);
                      setIsChangePasswordOpen(true);
                    }}
                    className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-start text-sm text-text-primary transition hover:bg-surface-muted"
                  >
                    <LockKeyhole size={15} className="text-text-muted" />
                    {t.profilePage.changePassword}
                  </button>

                  <div className="my-1 border-t border-border" />

                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-start text-sm font-medium text-rose-600 transition hover:bg-rose-50"
                  >
                    <LogOut size={15} />
                    {t.nav.signOut}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      <AnimatePresence>
      {isEditProfileOpen && profile && (
        <EditProfileModal
          key="sa-edit-profile"
          profile={profile}
          onClose={() => setIsEditProfileOpen(false)}
          onUpdated={setProfile}
        />
      )}
      </AnimatePresence>

      <AnimatePresence>
      {isChangePasswordOpen && (
        <ChangePasswordModal
          key="sa-change-password"
          onClose={() => setIsChangePasswordOpen(false)}
          onChanged={() => {
            setIsChangePasswordOpen(false);
            router.replace("/login");
          }}
        />
      )}
      </AnimatePresence>
    </>
  );
}
