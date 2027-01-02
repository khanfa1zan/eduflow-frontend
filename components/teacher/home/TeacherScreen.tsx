"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, Clock, Layers } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import { apiRequest, ApiError } from "@/lib/api/api-client";
import { DashboardSkeleton, LoadingReveal } from "@/components/ui/Skeleton";
import { useAppSelector } from "@/lib/store/hooks";
import { useLanguage } from "@/providers/LanguageProvider";

interface Batch {
  id: number;
  batchName: string;
  startTime: string;
  endTime: string;
  active: boolean;
}

function formatTime(time: string): string {
  const [hours, minutes] = time.split(":").map(Number);

  return new Date(2000, 0, 1, hours, minutes).toLocaleTimeString("en-IN", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

export default function TeacherScreen() {
  const { t } = useLanguage();
  const shouldReduceMotion = useReducedMotion();
  const [batches, setBatches] = useState<Batch[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const user = useAppSelector((state) => state.auth.user);

  useEffect(() => {
    let active = true;

    async function fetchBatches() {
      try {
        const response = await apiRequest<Batch[]>("/api/batches/my");
        if (!active) return;
        setBatches(response);
      } catch (err) {
        if (!active) return;
        if (err instanceof ApiError) {
          setError(`${t.teacherHome.failedToLoadAssignedBatches} (${err.status})`);
        } else {
          setError(t.teacherHome.connectionError);
        }
      } finally {
        if (active) setIsLoading(false);
      }
    }

    void fetchBatches();

    return () => {
      active = false;
    };
  }, [
    t.teacherHome.connectionError,
    t.teacherHome.failedToLoadAssignedBatches,
  ]);

  const rawName = user?.fullName?.trim() || "";
  const greetingName = rawName || t.common.teacherRole;

  if (isLoading) {
    return <DashboardSkeleton variant="teacherHome" />;
  }

  return (
    <LoadingReveal>
      <section className="space-y-6">
        {/* Clean Editorial Header */}
        <div className="flex flex-wrap items-end justify-between gap-3 border-b border-border pb-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-primary">
              Instructor Portal
            </p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight text-text-primary">
              {t.teacherHome.greetingPrefix} {greetingName}
            </h1>
            <p className="mt-1 text-xs text-text-muted sm:text-sm">
              <span className="font-medium tabular-nums text-text-secondary">
                {batches.length}
              </span>{" "}
              {batches.length === 1
                ? t.teacherHome.singleAssignedBatch
                : t.teacherHome.assignedBatchesCount}
            </p>
          </div>
        </div>

        {error && (
          <p className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-700">
            {error}
          </p>
        )}

        {!error && batches.length === 0 && (
          <div className="ui-card rounded-xl p-8 text-center">
            <p className="text-sm text-text-muted">
              {t.common.noAssignedBatchesFound}
            </p>
          </div>
        )}

        {!error && batches.length > 0 && (
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
            {batches.map((batch, index) => (
              <motion.div
                key={batch.id}
                initial={
                  shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 8 }
                }
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: shouldReduceMotion ? 0 : 0.25,
                  delay: shouldReduceMotion ? 0 : Math.min(index * 0.03, 0.2),
                }}
              >
                <Link
                  href={`/teacher/attendance?batchId=${batch.id}`}
                  className="ui-card ui-card-hover group flex h-full min-w-0 flex-col justify-between rounded-xl p-4"
                >
                  <div className="min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border bg-surface-muted text-primary transition-colors group-hover:border-primary/25 group-hover:bg-primary/10">
                        <Layers size={17} strokeWidth={1.85} />
                      </span>
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200/80 bg-emerald-50 px-2 py-0.5 text-[10px] font-medium text-emerald-700">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                        Active
                      </span>
                    </div>

                    <h3 className="mt-3 truncate text-sm font-semibold leading-snug tracking-tight text-text-primary">
                      {batch.batchName}
                    </h3>

                    <p className="mt-1 flex items-center gap-1.5 text-xs text-text-muted">
                      <Clock size={12.5} className="shrink-0" />
                      <span dir="ltr" className="truncate tabular-nums">
                        {formatTime(batch.startTime)} –{" "}
                        {formatTime(batch.endTime)}
                      </span>
                    </p>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-border pt-3">
                    <span className="text-[11px] text-text-muted">
                      Attendance · Students · Fees
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-primary">
                      <span>{t.teacherHome.open}</span>
                      <ArrowRight
                        size={13}
                        className="shrink-0 transition-transform group-hover:translate-x-0.5"
                      />
                    </span>
                  </div>
                </Link>
              </motion.div>
            ))}
          </div>
        )}
      </section>
    </LoadingReveal>
  );
}
