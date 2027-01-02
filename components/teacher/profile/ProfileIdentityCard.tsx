"use client";

import { useLanguage } from "@/providers/LanguageProvider";

interface ProfileIdentityCardProps {
  teacherName: string;
  designation: string;
  teacherId: string;
  batchCount: number;
  daysConducted: number;
  attendancePercentage: number;
}

export default function ProfileIdentityCard({
  teacherName,
  designation,
  teacherId,
  batchCount,
  daysConducted,
  attendancePercentage,
}: ProfileIdentityCardProps) {
  const { t } = useLanguage();

  return (
    <section className="ui-card rounded-2xl p-6">
      <div className="flex flex-col items-center text-center">
        <div className="flex h-20 w-20 items-center justify-center rounded-full bg-primary text-xl font-semibold text-white">
          {teacherName
            .split(" ")
            .filter(Boolean)
            .slice(0, 2)
            .map((part) => part[0])
            .join("")
            .toUpperCase()}
        </div>

        <span className="mt-3 rounded-full border border-emerald-200/80 bg-emerald-50 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-emerald-800">
          {t.profilePage.verifiedFaculty}
        </span>

        <h2 className="mt-2 text-lg font-bold">{teacherName}</h2>

        <p className="mt-1 text-sm font-medium text-primary">{designation}</p>

        <p className="mt-2 text-xs text-text-muted">
          {t.common.instituteName} · {t.profilePage.idPrefix} {teacherId}
        </p>
      </div>

      <div className="mt-6 grid grid-cols-3 gap-2 rounded-lg bg-surface-muted p-3 text-center">
        <div>
          <p className="text-xl font-bold text-primary">{batchCount}</p>
          <p className="mt-1 text-[10px] text-text-muted">
            {t.profilePage.assignedBatchesLabel}
          </p>
        </div>

        <div>
          <p className="text-xl font-bold text-primary">{daysConducted}</p>
          <p className="mt-1 text-[10px] text-text-muted">
            {t.profilePage.daysPresent}
          </p>
        </div>

        <div>
          <p className="text-xl font-bold text-primary">
            {attendancePercentage}%
          </p>
          <p className="mt-1 text-[10px] text-text-muted">
            {t.profilePage.myAttendancePercent}
          </p>
        </div>
      </div>
    </section>
  );
}
