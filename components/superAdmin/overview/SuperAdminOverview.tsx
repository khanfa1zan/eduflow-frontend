"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import {
  AlertCircle,
  ChevronRight,
  GraduationCap,
  IndianRupee,
  Layers,
  TrendingUp,
  Users,
  Wallet,
} from "lucide-react";
import { apiRequest } from "@/lib/api/api-client";
import { DashboardSkeleton, LoadingReveal } from "@/components/ui/Skeleton";
import Spinner from "@/components/ui/Spinner";
import SuperAdminBottomNav from "../layout/SuperAdminBottomNav";
import AnimatedNumber from "./AnimatedNumber";
import MonthPicker from "./MonthPicker";

interface Batch {
  id: number;
  batchName: string;
  startTime: string;
  endTime: string;
  isActive: boolean;
}

interface FeeSummary {
  totalStudents: number;
  paidCount: number;
  overdueCount: number;
  totalExpectedAmount: number;
  totalPaidAmount: number;
  totalOverdueAmount: number;
}

interface BatchFinancial extends Batch {
  financial: FeeSummary;
}

const SECTION_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

function getCurrentMonth() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

function formatCurrency(amount: number) {
  return `₹${amount.toLocaleString("en-IN")}`;
}

function formatMonth(month: string) {
  const [year, monthNumber] = month.split("-").map(Number);
  return new Date(year, monthNumber - 1).toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
  });
}

export default function SuperAdminOverview() {
  const shouldReduceMotion = useReducedMotion();

  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonth);
  const [overall, setOverall] = useState<FeeSummary | null>(null);
  const [batches, setBatches] = useState<BatchFinancial[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function fetchOverview() {
      try {
        setLoading(true);
        setError("");

        const feeMonth = `${selectedMonth}-01`;

        const [summary, batchList] = await Promise.all([
          apiRequest<FeeSummary>(`/api/fees/summary?feeMonth=${feeMonth}`),
          apiRequest<Batch[]>("/api/batches"),
        ]);

        const activeBatches = batchList.filter((batch) => batch.isActive);

        const batchResults = await Promise.all(
          activeBatches.map(async (batch) => {
            const financial = await apiRequest<FeeSummary>(
              `/api/fees/summary?feeMonth=${feeMonth}&batchId=${batch.id}`,
            );

            return { ...batch, financial };
          }),
        );

        if (!active) return;

        setOverall(summary);
        setBatches(batchResults);
      } catch (err) {
        if (!active) return;
        setError(
          err instanceof Error
            ? err.message
            : "Failed to load financial overview.",
        );
      } finally {
        if (active) setLoading(false);
      }
    }

    void fetchOverview();

    return () => {
      active = false;
    };
  }, [selectedMonth]);

  const collectionRate =
    overall && overall.totalExpectedAmount > 0
      ? Math.round(
          (overall.totalPaidAmount / overall.totalExpectedAmount) * 100,
        )
      : 0;

  const financialCards = overall
    ? [
        {
          label: "Expected Revenue",
          amount: overall.totalExpectedAmount,
          Icon: Wallet,
          iconStyle: "bg-emerald-500/10 text-primary border border-emerald-500/15",
          amountStyle: "text-text-primary",
        },
        {
          label: "Collected Amount",
          amount: overall.totalPaidAmount,
          Icon: IndianRupee,
          iconStyle: "bg-emerald-500/12 text-[#0a452e] border border-emerald-600/15",
          amountStyle: "text-[#0a452e]",
        },
        {
          label: "Outstanding Amount",
          amount: overall.totalOverdueAmount,
          Icon: AlertCircle,
          iconStyle: "bg-rose-500/10 text-rose-600 border border-rose-500/15",
          amountStyle: "text-rose-700",
        },
        {
          label: "Collection Rate",
          amount: collectionRate,
          Icon: TrendingUp,
          iconStyle: "bg-teal-500/10 text-teal-700 border border-teal-500/15",
          amountStyle: "text-text-primary",
          percentage: true,
        },
      ]
    : [];

  const statCards = overall
    ? [
        {
          label: "Total Students",
          value: overall.totalStudents,
          Icon: Users,
        },
        {
          label: "Total Course Batches",
          value: batches.length,
          Icon: Layers,
        },
      ]
    : [];

  return (
    <div className="overview-ambient-bg min-h-screen">
      <main className="fix relative z-10 space-y-6 py-6">
        {loading && !overall ? (
          <DashboardSkeleton variant="overview" />
        ) : (
          <LoadingReveal className="space-y-6">
            {overall ? (
              <>
                {/* Clean Editorial Header */}
                <section className="flex flex-wrap items-end justify-between gap-3 border-b border-border/80 pb-4">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-primary">
                      Super Admin
                    </p>
                    <h1 className="mt-1 text-2xl font-semibold tracking-tight text-text-primary">
                      Institute Overview
                    </h1>
                    <p className="mt-1 text-xs text-text-muted sm:text-sm">
                      Student, course batch, and fee performance for{" "}
                      <span className="font-medium text-text-secondary">
                        {formatMonth(selectedMonth)}
                      </span>
                    </p>
                  </div>
                </section>

                {/* Summary Statistics (Glass Cards) */}
                <section
                  aria-label="Overview statistics"
                  className="grid grid-cols-2 gap-3.5"
                >
                  {statCards.map((stat, index) => {
                    const StatIcon = stat.Icon;
                    return (
                      <motion.div
                        key={stat.label}
                        initial={
                          shouldReduceMotion
                            ? { opacity: 1 }
                            : { opacity: 0, y: 8 }
                        }
                        animate={{ opacity: 1, y: 0 }}
                        transition={{
                          duration: shouldReduceMotion ? 0 : 0.28,
                          delay: shouldReduceMotion ? 0 : index * 0.04,
                          ease: SECTION_EASE,
                        }}
                        className="overview-glass-card flex items-center justify-between gap-3 rounded-2xl p-4 sm:p-5"
                      >
                        <div className="min-w-0">
                          <p className="text-[11px] font-semibold uppercase tracking-wider text-text-muted">
                            {stat.label}
                          </p>
                          <p className="mt-1.5 text-2xl font-semibold tracking-tight tabular-nums text-text-primary sm:text-3xl">
                            <AnimatedNumber value={stat.value} />
                          </p>
                        </div>

                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-emerald-500/15 bg-emerald-500/10 text-primary">
                          <StatIcon
                            className="h-[18px] w-[18px]"
                            strokeWidth={1.9}
                          />
                        </span>
                      </motion.div>
                    );
                  })}
                </section>

                {/* Financial Overview (Glass Cards + Full-Width Month Picker) */}
                <section className="space-y-4">
                  <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                    <div>
                      <h2 className="text-base font-semibold tracking-tight text-text-primary">
                        Course Fee Overview
                      </h2>
                      <p className="mt-0.5 text-xs text-text-muted">
                        Showing records for{" "}
                        <span className="font-medium text-text-secondary">
                          {formatMonth(selectedMonth)}
                        </span>
                      </p>
                    </div>

                    <div className="flex w-full items-center gap-2.5 md:w-auto">
                      {loading && (
                        <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-emerald-500/20 bg-white/80 px-2.5 py-1 text-[11px] font-medium text-primary backdrop-blur-sm">
                          <Spinner size="xs" />
                          Updating...
                        </span>
                      )}
                      <div className="w-full md:w-auto md:min-w-[300px]">
                        <MonthPicker
                          value={selectedMonth}
                          onChange={setSelectedMonth}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
                    {financialCards.map((card, index) => {
                      const MetricIcon = card.Icon;
                      return (
                        <motion.div
                          key={card.label}
                          initial={
                            shouldReduceMotion
                              ? { opacity: 1 }
                              : { opacity: 0, y: 8 }
                          }
                          animate={{ opacity: 1, y: 0 }}
                          transition={{
                            duration: shouldReduceMotion ? 0 : 0.28,
                            delay: shouldReduceMotion ? 0 : 0.05 + index * 0.04,
                            ease: SECTION_EASE,
                          }}
                          className="overview-glass-card rounded-2xl p-4 sm:p-5"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-xs font-medium leading-snug text-text-muted">
                              {card.label}
                            </p>
                            <span
                              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${card.iconStyle}`}
                            >
                              <MetricIcon
                                className="h-3.5 w-3.5"
                                strokeWidth={2}
                              />
                            </span>
                          </div>

                          <p
                            className={`mt-3 text-xl font-semibold tracking-tight tabular-nums sm:text-2xl ${card.amountStyle}`}
                          >
                            <AnimatedNumber
                              value={card.amount}
                              format={
                                card.percentage
                                  ? (val) => `${val}%`
                                  : formatCurrency
                              }
                            />
                          </p>
                        </motion.div>
                      );
                    })}
                  </div>
                </section>

                {/* Compact Structured Course Batch-wise Collection */}
                <section className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-base font-semibold tracking-tight text-text-primary">
                      Course Batch-wise Collection
                    </h2>
                    <span className="rounded-full border border-emerald-500/15 bg-white/75 px-2.5 py-0.5 text-[11px] font-medium tabular-nums text-text-secondary backdrop-blur-sm">
                      {batches.length}{" "}
                      {batches.length === 1 ? "Course Batch" : "Course Batches"}
                    </span>
                  </div>

                  {error && (
                    <p
                      role="alert"
                      className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700"
                    >
                      {error}
                    </p>
                  )}

                  {batches.length === 0 ? (
                    <div className="overview-glass-card rounded-2xl p-6 text-center text-sm text-text-muted">
                      No course batches found.
                    </div>
                  ) : (
                    <div className="overview-batch-list overflow-hidden rounded-2xl divide-y divide-border/80">
                      {batches.map((batch, index) => {
                        const expected = batch.financial.totalExpectedAmount;
                        const collected = batch.financial.totalPaidAmount;
                        const rate =
                          expected > 0
                            ? Math.round((collected / expected) * 100)
                            : 0;
                        const clampedRate = Math.min(100, Math.max(0, rate));

                        return (
                          <motion.div
                            key={batch.id}
                            initial={
                              shouldReduceMotion
                                ? { opacity: 1 }
                                : { opacity: 0, y: 6 }
                            }
                            animate={{ opacity: 1, y: 0 }}
                            transition={{
                              duration: shouldReduceMotion ? 0 : 0.24,
                              delay: shouldReduceMotion
                                ? 0
                                : Math.min(index * 0.03, 0.2),
                              ease: SECTION_EASE,
                            }}
                          >
                            <Link
                              href={`/super-admin/fees?batchId=${batch.id}`}
                              className="group flex items-center gap-3 px-4 py-3.5 transition-colors hover:bg-emerald-500/[0.04]"
                            >
                              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-emerald-500/15 bg-emerald-500/10 text-primary transition-colors group-hover:bg-primary group-hover:text-white">
                                <GraduationCap className="h-[17px] w-[17px]" strokeWidth={1.9} />
                              </span>

                              <div className="min-w-0 flex-1 space-y-1.5">
                                <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5">
                                  <div className="flex min-w-0 items-baseline gap-2">
                                    <p className="truncate text-sm font-semibold text-text-primary">
                                      {batch.batchName}
                                    </p>
                                    <span className="shrink-0 text-[11px] font-medium tabular-nums text-text-muted">
                                      {batch.financial.totalStudents} students
                                    </span>
                                  </div>

                                  <div className="flex shrink-0 items-center gap-2.5">
                                    <p className="text-xs font-semibold tabular-nums text-text-primary">
                                      {formatCurrency(collected)}
                                      <span className="font-normal text-text-muted">
                                        {" "}
                                        / {formatCurrency(expected)}
                                      </span>
                                    </p>
                                    <span className="inline-flex min-w-[40px] justify-center rounded-full border border-emerald-500/20 bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold tabular-nums text-primary">
                                      {rate}%
                                    </span>
                                  </div>
                                </div>

                                <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-muted">
                                  <motion.div
                                    initial={
                                      shouldReduceMotion
                                        ? { width: `${clampedRate}%` }
                                        : { width: "0%" }
                                    }
                                    animate={{ width: `${clampedRate}%` }}
                                    transition={{
                                      duration: shouldReduceMotion ? 0 : 0.5,
                                      delay: shouldReduceMotion
                                        ? 0
                                        : Math.min(index * 0.03, 0.18),
                                      ease: SECTION_EASE,
                                    }}
                                    className="h-full rounded-full bg-gradient-to-r from-[#0f5a3e] to-[#10b981]"
                                  />
                                </div>
                              </div>

                              <ChevronRight className="h-4 w-4 shrink-0 text-text-muted/80 transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
                            </Link>
                          </motion.div>
                        );
                      })}
                    </div>
                  )}
                </section>
              </>
            ) : (
              error && (
                <p
                  role="alert"
                  className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
                >
                  {error}
                </p>
              )
            )}
          </LoadingReveal>
        )}
      </main>

      {/* <SuperAdminBottomNav /> */}
    </div>
  );
}
