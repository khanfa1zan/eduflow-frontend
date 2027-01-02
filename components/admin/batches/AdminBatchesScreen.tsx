"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Clock, Layers } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import { apiRequest, ApiError } from "@/lib/api/api-client";
import { DashboardSkeleton, LoadingReveal } from "@/components/ui/Skeleton";
import { useLanguage } from "@/providers/LanguageProvider";

interface Batch {
  id: number;
  batchName: string;
  startTime: string;
  endTime: string;
  active: boolean;
  createdAt?: string | null;
}

function compareBatchesLatestFirst(a: Batch, b: Batch): number {
  const aTime = a.createdAt ? Date.parse(a.createdAt) : NaN;
  const bTime = b.createdAt ? Date.parse(b.createdAt) : NaN;
  if (Number.isFinite(aTime) && Number.isFinite(bTime) && bTime !== aTime) {
    return bTime - aTime;
  }
  return b.id - a.id;
}

function formatTime(time: string): string {
  const [hours, minutes] = time.split(":").map(Number);
  return new Date(2000, 0, 1, hours, minutes).toLocaleTimeString("en-IN", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

export default function AdminBatchesScreen() {
  const shouldReduceMotion = useReducedMotion();
  const [batches, setBatches] = useState<Batch[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { t } = useLanguage();

  useEffect(() => {
    async function fetchBatches() {
      try {
        const response = await apiRequest<Batch[]>("/api/batches/active");
        setBatches([...response].sort(compareBatchesLatestFirst));
      } catch (err) {
        if (err instanceof ApiError) {
          setError(`Failed to load course batches (${err.status}).`);
        } else {
          setError("Unable to connect to the server.");
        }
      } finally {
        setIsLoading(false);
      }
    }
    fetchBatches();
  }, []);

  if (isLoading) {
    return <DashboardSkeleton variant="batches" />;
  }

  return (
    <LoadingReveal>
      <section className="space-y-5">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-text-primary sm:text-2xl">
            Course Batches
          </h1>
          <p className="mt-1 text-xs text-text-muted sm:text-sm">
            All active course batches at EduFlow Institute
          </p>
        </div>

        {error && (
          <p className="rounded-2xl border border-red-200/80 bg-red-50/90 p-4 text-sm font-medium text-red-700">
            {error}
          </p>
        )}

        {!error && batches.length === 0 && (
          <div className="ui-card rounded-2xl p-8 text-center">
            <p className="text-sm font-medium text-text-secondary">
              {t.common.noActiveBatchesFound}
            </p>
          </div>
        )}

        {!error && batches.length > 0 && (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {batches.map((batch, index) => (
              <motion.div
                key={batch.id}
                initial={
                  shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 10 }
                }
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: shouldReduceMotion ? 0 : 0.3,
                  delay: shouldReduceMotion ? 0 : Math.min(index * 0.04, 0.25),
                }}
                className="ui-card ui-card-hover flex flex-col justify-between rounded-2xl p-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-start gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                      <Layers size={18} />
                    </span>
                    <div className="min-w-0">
                      <h3 className="truncate text-base font-bold tracking-tight text-text-primary">
                        {batch.batchName}
                      </h3>
                      <p className="mt-1 flex items-center gap-1.5 text-xs font-medium text-text-secondary">
                        <Clock size={13} className="shrink-0 text-primary" />
                        <span>
                          {formatTime(batch.startTime)} –{" "}
                          {formatTime(batch.endTime)}
                        </span>
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 rounded-full border border-emerald-200/80 bg-emerald-50/90 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-700">
                    Active
                  </span>
                </div>

                <div className="mt-4 flex flex-wrap gap-2 border-t border-border pt-3.5">
                  <Link
                    href={`/admin/students?batchId=${batch.id}`}
                    className="flex-1 rounded-xl border border-primary/20 bg-primary/6 py-2 text-center text-xs font-semibold text-primary transition hover:bg-primary hover:text-white"
                  >
                    Students
                  </Link>
                  <Link
                    href={`/admin/attendance?batchId=${batch.id}`}
                    className="flex-1 rounded-xl border border-primary/20 bg-primary/6 py-2 text-center text-xs font-semibold text-primary transition hover:bg-primary hover:text-white"
                  >
                    Attendance
                  </Link>
                  <Link
                    href={`/admin/fees?batchId=${batch.id}`}
                    className="flex-1 rounded-xl border border-primary/20 bg-primary/6 py-2 text-center text-xs font-semibold text-primary transition hover:bg-primary hover:text-white"
                  >
                    Course Fees
                  </Link>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </section>
    </LoadingReveal>
  );
}
