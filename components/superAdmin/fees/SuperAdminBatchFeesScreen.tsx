"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AlertCircle, IndianRupee, Wallet } from "lucide-react";
import { apiRequest } from "@/lib/api/api-client";
import {
  DashboardSkeleton,
  LoadingReveal,
  Skeleton,
} from "@/components/ui/Skeleton";
import Spinner from "@/components/ui/Spinner";
import { useLanguage } from "@/providers/LanguageProvider";
import { useToast } from "@/providers/ToastProvider";

import FeesList, { type FeeStudent } from "@/components/teacher/fees/FeesList";
import MarkPaidModal, {
  type FeeMonth,
} from "@/components/teacher/fees/MarkPaidModal";
import PaymentSuccessModal from "@/components/teacher/fees/PaymentSuccessModal";

interface Props {
  batchId: string;
}

interface FeeResponse {
  id: number;
  studentId: number;
  studentName: string;
  feeMonth: string;
  dueDate: string;
  status: "PAID" | "OVERDUE";
  paidAt: string | null;
  paidBy: number | null;
}

interface FeeSummary {
  totalStudents: number;
  paidCount: number;
  overdueCount: number;
  totalExpectedAmount: number;
  totalPaidAmount: number;
  totalOverdueAmount: number;
}

interface PaymentSuccess {
  studentName: string;
  amountPaid: number;
  paidMonths: string[];
  remainingAmount: number;
}

const MONTHLY_FEE = 300;

function getCurrentMonth() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

function toFeeMonth(month: string) {
  return `${month}-01`;
}

function formatMonth(date: string) {
  return new Date(`${date}T00:00:00`).toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
  });
}

function changeMonth(month: string, amount: number) {
  const [year, monthNumber] = month.split("-").map(Number);
  const date = new Date(year, monthNumber - 1 + amount, 1);

  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

function formatCurrency(amount: number) {
  return `₹${amount.toLocaleString("en-IN")}`;
}

export default function SuperAdminBatchFeesScreen({ batchId }: Props) {
  const { t } = useLanguage();
  const { showToast } = useToast();

  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonth);
  const [summary, setSummary] = useState<FeeSummary | null>(null);
  const [students, setStudents] = useState<FeeStudent[]>([]);
  const [overdueMonths, setOverdueMonths] = useState<
    Record<number, FeeMonth[]>
  >({});
  const [selectedStudent, setSelectedStudent] = useState<FeeStudent | null>(
    null,
  );
  const [paymentSuccess, setPaymentSuccess] = useState<PaymentSuccess | null>(
    null,
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const feeMonth = toFeeMonth(selectedMonth);

  useEffect(() => {
    let active = true;

    async function fetchFees() {
      try {
        setLoading(true);
        setError("");

        const [feeSummary, fees] = await Promise.all([
          apiRequest<FeeSummary>(
            `/api/fees/summary?feeMonth=${feeMonth}&batchId=${batchId}`,
          ),
          apiRequest<FeeResponse[]>(
            `/api/fees?feeMonth=${feeMonth}&batchId=${batchId}`,
          ),
        ]);

        const arrearsEntries = await Promise.all(
          fees.map(async (fee) => {
            const arrears = await apiRequest<FeeResponse[]>(
              `/api/fees/arrears?studentId=${fee.studentId}&feeMonth=${feeMonth}`,
            );

            return [
              fee.studentId,
              arrears.map((item) => ({
                id: item.id,
                feeMonth: item.feeMonth,
                label: formatMonth(item.feeMonth),
              })),
            ] as const;
          }),
        );

        if (!active) return;

        const arrearsMap: Record<number, FeeMonth[]> =
          Object.fromEntries(arrearsEntries);

        setSummary(feeSummary);
        setOverdueMonths(arrearsMap);

        setStudents(
          fees.map((fee) => {
            const pendingMonths = arrearsMap[fee.studentId] ?? [];

            return {
              id: fee.studentId,
              rollNumber: `ST${String(fee.studentId).padStart(3, "0")}`,
              fullName: fee.studentName,
              status: pendingMonths.length === 0 ? "PAID" : "OVERDUE",
              overdueMonths: pendingMonths.length,
            };
          }),
        );
      } catch (err) {
        if (!active) return;

        setSummary(null);
        setStudents([]);
        setOverdueMonths({});
        setError(
          err instanceof Error ? err.message : t.feesPage.failedToLoadFees,
        );
      } finally {
        if (active) setLoading(false);
      }
    }

    if (!batchId) {
      setError(t.common.pleaseSelectBatchFirst);
      setLoading(false);
      return;
    }

    void fetchFees();

    return () => {
      active = false;
    };
  }, [batchId, feeMonth, t.common.pleaseSelectBatchFirst, t.feesPage.failedToLoadFees]);

  async function handleConfirmPayment(selectedMonths: FeeMonth[]) {
    if (!selectedStudent || selectedMonths.length === 0) return;

    try {
      const feeIds = selectedMonths.map((month) => month.id);

      if (feeIds.length === 1) {
        await apiRequest<void>("/api/fees/paid", {
          method: "PATCH",
          body: JSON.stringify({ feeId: feeIds[0] }),
        });
      } else {
        await apiRequest<void>("/api/fees/paid/bulk", {
          method: "PATCH",
          body: JSON.stringify({ feeIds }),
        });
      }

      const studentId = selectedStudent.id;

      const remainingMonths = (overdueMonths[studentId] ?? []).filter(
        (month) => !feeIds.includes(month.id),
      );

      setOverdueMonths((current) => ({
        ...current,
        [studentId]: remainingMonths,
      }));

      setStudents((current) =>
        current.map((student) =>
          student.id === studentId
            ? {
                ...student,
                status: remainingMonths.length === 0 ? "PAID" : "OVERDUE",
                overdueMonths: remainingMonths.length,
              }
            : student,
        ),
      );

      setPaymentSuccess({
        studentName: selectedStudent.fullName,
        amountPaid: selectedMonths.length * MONTHLY_FEE,
        paidMonths: selectedMonths.map((month) => month.label),
        remainingAmount: remainingMonths.length * MONTHLY_FEE,
      });

      showToast({
        variant: "success",
        title: t.feesPage.paymentRecordedToastTitle,
        description: `${selectedStudent.fullName} · ${selectedMonths.length} ${t.feesPage.monthMarkedPaidSuffix}`,
      });

      setSelectedStudent(null);

      // Refresh the selected month's financial summary.
      try {
        const updatedSummary = await apiRequest<FeeSummary>(
          `/api/fees/summary?feeMonth=${feeMonth}&batchId=${batchId}`,
        );
        setSummary(updatedSummary);
      } catch {
        // Payment is already successful; keep the existing summary if refresh fails.
      }
    } catch (err) {
      const message =
        err instanceof Error ? err.message : t.feesPage.failedToMarkFees;
      setError(message);
      showToast({
        variant: "error",
        title: t.feesPage.paymentFailedToastTitle,
        description: message,
      });
      throw err instanceof Error ? err : new Error(message);
    }
  }

  const financialCards = summary
    ? [
        {
          label: t.overview.expectedRevenue,
          amount: summary.totalExpectedAmount,
          Icon: Wallet,
          cardClass: "fee-glass-expected",
          iconClass: "border border-emerald-500/15 bg-emerald-500/10 text-primary",
          amountClass: "text-text-primary",
        },
        {
          label: t.overview.collectedAmount,
          amount: summary.totalPaidAmount,
          Icon: IndianRupee,
          cardClass: "fee-glass-collected",
          iconClass: "border border-emerald-600/20 bg-emerald-500/12 text-[#0a452e]",
          amountClass: "text-[#0a452e]",
        },
        {
          label: t.overview.outstandingAmount,
          amount: summary.totalOverdueAmount,
          Icon: AlertCircle,
          cardClass: "fee-glass-outstanding",
          iconClass: "border border-rose-500/15 bg-rose-500/10 text-rose-600",
          amountClass: "text-rose-700",
        },
      ]
    : [];

  return (
    <div className="overview-ambient-bg font-body min-h-screen">
      <main className="fix relative z-10 space-y-6 py-6">
        <div className="border-b border-border/80 pb-4">
          <p className="text-[12px] font-medium uppercase tracking-wider text-primary">
            Super Admin
          </p>
          <h1 className="font-heading mt-1 text-[26px] font-semibold leading-tight tracking-tight text-text-primary sm:text-[30px]">
            {t.feesPage.batchFeesTitle}
          </h1>
          <p className="mt-1.5 text-[14px] font-normal leading-relaxed text-text-muted">
            {t.feesPage.batchFeesSubtitle}
          </p>
        </div>

        <section className="space-y-3.5">
          <div>
            <h2 className="font-heading text-[20px] font-semibold leading-snug tracking-tight text-text-primary">
              {t.overview.financialOverview}
            </h2>
            <div className="mt-1 flex items-center gap-2">
              <p className="text-xs text-text-muted">
                {formatMonth(feeMonth)}
              </p>
              {loading && summary && (
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/20 bg-white/80 px-2 py-0.5 text-[11px] font-medium text-primary">
                  <Spinner size="xs" />
                  {t.common.updating}
                </span>
              )}
            </div>
          </div>

          {loading && !summary ? (
            <div
              role="status"
              aria-busy="true"
              aria-label={t.common.loading}
              className="grid grid-cols-1 gap-3.5 sm:grid-cols-3"
            >
              <span className="sr-only">{t.common.loading}</span>
              {[1, 2, 3].map((item) => (
                <Skeleton key={item} className="h-24 rounded-2xl" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
              {financialCards.map((card, index) => {
                const Icon = card.Icon;
                return (
                  <motion.div
                    key={card.label}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.04, duration: 0.26 }}
                    className={`rounded-2xl p-4 sm:p-5 ${card.cardClass}`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-xs font-medium text-text-muted">
                        {card.label}
                      </p>
                      <span
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${card.iconClass}`}
                      >
                        <Icon className="h-4 w-4" strokeWidth={1.9} />
                      </span>
                    </div>
                    <p
                      dir="ltr"
                      className={`mt-3 w-fit text-xl font-semibold tracking-tight tabular-nums sm:text-2xl ${card.amountClass}`}
                    >
                      {formatCurrency(card.amount)}
                    </p>
                  </motion.div>
                );
              })}
            </div>
          )}
        </section>

        <section className="space-y-5">
          <div>
            <h2 className="font-heading text-[20px] font-semibold leading-snug tracking-tight text-text-primary">
              {t.feesPage.title}
            </h2>
            <p className="mt-1 text-[14px] font-normal text-text-muted">
              {t.feesPage.batchFeesSubtitle}
            </p>
          </div>

          <div className="overview-glass-card rounded-2xl p-4 sm:p-5">
            <div className="mb-3 flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold">
                  {t.feesPage.selectMonth}
                </p>
              </div>
              <span
                dir="ltr"
                className="rounded-lg bg-primary/10 px-3 py-1.5 text-xs font-semibold text-primary"
              >
                ₹{MONTHLY_FEE}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label={t.feesPage.previousMonth}
                onClick={() => {
                  setSelectedStudent(null);
                  setSelectedMonth((month) => changeMonth(month, -1));
                }}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-border text-xl transition hover:bg-surface-muted"
              >
                ‹
              </button>

              <input
                type="month"
                value={selectedMonth}
                onChange={(event) => {
                  if (!event.target.value) return;
                  setSelectedStudent(null);
                  setSelectedMonth(event.target.value);
                }}
                className="h-11 min-w-0 flex-1 rounded-xl border border-border bg-surface px-3 text-sm font-semibold outline-none focus:border-primary"
              />

              <button
                type="button"
                aria-label={t.feesPage.nextMonth}
                onClick={() => {
                  setSelectedStudent(null);
                  setSelectedMonth((month) => changeMonth(month, 1));
                }}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-border text-xl transition hover:bg-surface-muted"
              >
                ›
              </button>
            </div>

            <p className="mt-3 text-center text-sm font-semibold text-primary">
              {formatMonth(feeMonth)}
            </p>
          </div>
        </section>

        {error && (
          <p className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            {error}
          </p>
        )}

        {loading ? (
          <DashboardSkeleton variant="fees" />
        ) : (
          <LoadingReveal>
            {!error && students.length === 0 && (
              <p className="py-8 text-center text-sm text-text-muted">
                {t.feesPage.noStudentsForMonth}
              </p>
            )}

            <FeesList
              students={students}
              onMarkPaid={setSelectedStudent}
              showSummaryCards={false}
              controlsLayout="horizontal"
            />
          </LoadingReveal>
        )}

        <AnimatePresence>
        {selectedStudent && (
          <MarkPaidModal
            key={`sa-mark-paid-${selectedStudent.id}`}
            student={selectedStudent}
            overdueMonths={overdueMonths[selectedStudent.id] ?? []}
            onClose={() => setSelectedStudent(null)}
            onConfirm={handleConfirmPayment}
          />
        )}
        </AnimatePresence>

        <AnimatePresence>
        {paymentSuccess && (
          <PaymentSuccessModal
            key="sa-payment-success"
            {...paymentSuccess}
            onClose={() => setPaymentSuccess(null)}
          />
        )}
        </AnimatePresence>
      </main>

      {/* <SuperAdminBottomNav batchId={batchId} activeItem="Fees" /> */}
    </div>
  );
}
