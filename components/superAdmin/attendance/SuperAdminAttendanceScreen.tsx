"use client";

import { useEffect, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

import { apiRequest } from "@/lib/api/api-client";
import { Skeleton } from "@/components/ui/Skeleton";
import MarkAttendance from "@/components/teacher/attendance/MarkAttendance";
import ViewAttendance from "@/components/teacher/attendance/ViewAttendance";
import QRAttendance from "@/components/teacher/attendance/QRAttendance";
import TeacherAttendanceReport from "@/components/superAdmin/attendance/TeacherAttendanceReport";

type AttendanceTab = "MARK" | "VIEW" | "QR" | "TEACHER";

interface Batch {
  id: number;
  batchName: string;
  startTime: string;
  endTime: string;
  isActive: boolean;
}

export default function SuperAdminAttendanceScreen() {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();

  const batchIdFromUrl = Number(searchParams.get("batchId"));

  const [batches, setBatches] = useState<Batch[]>([]);
  const [loadingBatches, setLoadingBatches] = useState(true);
  const [batchError, setBatchError] = useState("");
  const [activeTab, setActiveTab] = useState<AttendanceTab>("QR");

  useEffect(() => {
    let active = true;

    async function fetchBatches() {
      try {
        const response = await apiRequest<Batch[]>("/api/batches");

        if (!active) return;

        setBatches(response.filter((batch) => batch.isActive));
      } catch (err) {
        if (!active) return;
        setBatchError(
          err instanceof Error
            ? err.message
            : "Failed to load course batches.",
        );
      } finally {
        if (active) setLoadingBatches(false);
      }
    }

    void fetchBatches();

    return () => {
      active = false;
    };
  }, []);

  const selectedBatchId = useMemo(() => {
    if (batches.length === 0) return null;
    const validBatch = batches.some((batch) => batch.id === batchIdFromUrl);
    return validBatch ? batchIdFromUrl : batches[0].id;
  }, [batches, batchIdFromUrl]);

  useEffect(() => {
    if (loadingBatches || batches.length === 0 || selectedBatchId === null) {
      return;
    }

    const validBatch = batches.some((batch) => batch.id === batchIdFromUrl);
    if (!validBatch) {
      router.replace(`${pathname}?batchId=${selectedBatchId}`);
    }
  }, [batches, batchIdFromUrl, loadingBatches, pathname, router, selectedBatchId]);

  const selectedBatch = useMemo(
    () => batches.find((batch) => batch.id === selectedBatchId) ?? null,
    [batches, selectedBatchId],
  );

  function handleBatchChange(id: number) {
    router.replace(`${pathname}?batchId=${id}`);
  }

  const tabs: { id: AttendanceTab; label: string }[] = [
    { id: "QR", label: "QR Attendance" },
    { id: "MARK", label: "Mark Attendance" },
    { id: "VIEW", label: "View Attendance" },
    { id: "TEACHER", label: "Instructor Attendance" },
  ];

  return (
    <div className="overview-ambient-bg font-body min-h-screen">
      <main className="fix relative z-10 space-y-6 py-6">
        <section className="border-b border-border/80 pb-4">
          <p className="text-[12px] font-medium uppercase tracking-wider text-primary">
            Super Admin
          </p>
          <h1 className="font-heading mt-1 text-[26px] font-semibold leading-tight tracking-tight text-text-primary sm:text-[30px]">
            {selectedBatch ? `${selectedBatch.batchName} Attendance` : "Attendance"}
          </h1>
          <p className="mt-1.5 text-[14px] font-normal leading-relaxed text-text-muted">
            Manage student and instructor attendance.
          </p>
        </section>

        {loadingBatches ? (
          <div
            role="status"
            aria-busy="true"
            aria-label="Loading course batches..."
            className="space-y-2"
          >
            <span className="sr-only">Loading course batches...</span>
            <Skeleton className="h-11 w-full rounded-xl" />
          </div>
        ) : batchError ? (
          <p className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {batchError}
          </p>
        ) : batches.length === 0 || selectedBatchId === null ? (
          <p className="rounded-xl border border-border bg-surface p-5 text-center text-sm text-text-muted">
            No active course batches found.
          </p>
        ) : (
          <>
            <div className="ui-segment-track grid grid-cols-2 gap-1 rounded-xl p-1 sm:grid-cols-4">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`rounded-lg px-2 py-2.5 text-xs font-medium transition ${
                    activeTab === tab.id
                      ? "ui-segment-active font-semibold"
                      : "text-text-muted hover:text-text-primary"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {activeTab === "MARK" && <MarkAttendance batchId={selectedBatchId} />}

            {activeTab === "VIEW" && (
              <ViewAttendance
                batchId={selectedBatchId}
                batchName={selectedBatch?.batchName}
                variant="superAdmin"
              />
            )}

            {activeTab === "QR" && (
              <QRAttendance
                batchId={selectedBatchId}
                batchName={selectedBatch?.batchName}
              />
            )}

            {activeTab === "TEACHER" && (
              <TeacherAttendanceReport batchId={selectedBatchId} />
            )}
          </>
        )}
      </main>
    </div>
  );
}
