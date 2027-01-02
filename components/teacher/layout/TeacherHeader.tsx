"use client";

import Link from "next/link";
import EduFlowBrandMark from "@/components/ui/EduFlowBrandMark";
import { useLanguage } from "@/providers/LanguageProvider";

interface TeacherHeaderProps {
  teacherName: string;
}

export default function TeacherHeader({ teacherName }: TeacherHeaderProps) {
  const { t } = useLanguage();
  const trimmedName = teacherName.trim();
  const displayName = trimmedName || t.common.teacherRole;
  const initial = displayName.charAt(0).toUpperCase();

  return (
    <header className="ui-header sticky top-0 z-50">
      <div className="fix flex h-14 items-center justify-between gap-3 sm:h-16">
        <Link
          href="/teacher"
          aria-label="Go to Course Batches"
          className="flex min-w-0 items-center gap-2.5 rounded-lg transition hover:opacity-85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
        >
          <EduFlowBrandMark size="sm" />
          <div className="min-w-0 leading-tight">
            <h1 className="truncate text-sm font-semibold tracking-tight text-text-primary">
              {t.common.instituteName}
            </h1>
            <p className="hidden truncate text-[11px] text-text-muted sm:block">
              {t.common.teacherPortal}
            </p>
          </div>
        </Link>

        <div className="flex shrink-0 items-center gap-2.5">
          <div className="hidden text-end leading-tight sm:block">
            <p className="max-w-[180px] truncate text-xs font-medium text-text-primary">
              {displayName}
            </p>
            <p className="text-[11px] text-text-muted">
              {t.common.teacherRole}
            </p>
          </div>
          <span
            className="flex h-8 w-8 items-center justify-center rounded-full border border-border bg-surface-muted text-xs font-semibold text-primary"
            title={`${displayName} (${t.common.teacherRole})`}
          >
            {initial}
          </span>
        </div>
      </div>
    </header>
  );
}
