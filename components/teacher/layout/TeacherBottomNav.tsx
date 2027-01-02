"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import {
  CalendarCheck,
  Layers,
  UserRound,
  Users,
  Wallet,
} from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useLanguage } from "@/providers/LanguageProvider";

export default function TeacherBottomNav() {
  const { t } = useLanguage();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const shouldReduceMotion = useReducedMotion();

  const navItems = [
    {
      label: t.nav.batches,
      href: "/teacher",
      icon: Layers,
      requiresBatch: false,
    },
    {
      label: t.nav.students,
      href: "/teacher/students",
      icon: Users,
      requiresBatch: true,
    },
    {
      label: t.nav.attendance,
      href: "/teacher/attendance",
      icon: CalendarCheck,
      requiresBatch: true,
    },
    {
      label: t.nav.fees,
      href: "/teacher/fees",
      icon: Wallet,
      requiresBatch: true,
    },
    {
      label: t.nav.profile,
      href: "/teacher/profile",
      icon: UserRound,
      requiresBatch: false,
    },
  ] as const;

  const batchId = searchParams.get("batchId");
  const hasBatch = Boolean(batchId);
  const [showMessage, setShowMessage] = useState(false);

  useEffect(() => {
    if (!showMessage) return;

    const timer = window.setTimeout(() => setShowMessage(false), 2200);
    return () => window.clearTimeout(timer);
  }, [showMessage]);

  return (
    <>
      <AnimatePresence>
        {showMessage && (
          <motion.div
            initial={
              shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 8 }
            }
            animate={{ opacity: 1, y: 0 }}
            exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 6 }}
            transition={{ duration: shouldReduceMotion ? 0.08 : 0.16 }}
            className="fixed bottom-20 left-1/2 z-50 -translate-x-1/2 whitespace-nowrap rounded-lg bg-[#101915] px-4 py-2.5 text-xs font-medium text-white shadow-lg"
            role="status"
            aria-live="polite"
          >
            {t.common.pleaseSelectBatchFirst}
          </motion.div>
        )}
      </AnimatePresence>

      <nav
        aria-label="Primary navigation"
        className="ui-bottom-nav fixed inset-x-0 bottom-0 z-50 pb-[env(safe-area-inset-bottom)]"
      >
        <div className="fix grid grid-cols-5">
          {navItems.map((item) => {
            const disabled = item.requiresBatch && !hasBatch;
            const isActive = pathname === item.href;
            const href = batchId ? `${item.href}?batchId=${batchId}` : item.href;
            const Icon = item.icon;

            const content = (
              <>
                {isActive && !disabled && (
                  <motion.span
                    layoutId="teacher-nav-indicator"
                    className="absolute inset-x-4 top-0 h-[2px] rounded-b-full bg-primary sm:inset-x-8"
                    transition={
                      shouldReduceMotion
                        ? { duration: 0 }
                        : { type: "spring", stiffness: 460, damping: 36 }
                    }
                  />
                )}

                <Icon size={19} strokeWidth={isActive ? 2.2 : 1.75} />
                <span className="max-w-full truncate px-1 text-[10px] font-medium sm:text-[11px]">
                  {item.label}
                </span>
              </>
            );

            const className = `relative flex flex-col items-center justify-center gap-1 py-2.5 transition-colors ${
              disabled
                ? "text-text-muted/40"
                : isActive
                  ? "text-primary"
                  : "text-text-muted hover:text-text-primary"
            }`;

            if (disabled) {
              return (
                <button
                  key={item.href}
                  type="button"
                  onClick={() => setShowMessage(true)}
                  className={className}
                  aria-disabled="true"
                >
                  {content}
                </button>
              );
            }

            return (
              <Link
                key={item.href}
                href={href}
                aria-current={isActive ? "page" : undefined}
                className={className}
              >
                {content}
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}
