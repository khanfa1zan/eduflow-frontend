"use client";

import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";

export interface AdminFeeStudent {
  id: number;
  fullName: string;
  status: "PAID" | "OVERDUE";
  overdueMonths: number;
}

interface AdminFeesListProps {
  students: AdminFeeStudent[];
  onMarkPaid: (student: AdminFeeStudent) => void;
}

type StatusFilter = "ALL" | "PAID" | "OVERDUE";

export default function AdminFeesList({ students, onMarkPaid }: AdminFeesListProps) {
  const [search, setSearch] = useState("");
  const [activeFilter, setActiveFilter] = useState<StatusFilter>("ALL");

  const getStatus = (student: AdminFeeStudent) =>
    student.overdueMonths === 0 ? "PAID" : "OVERDUE";

  const paidCount = students.filter((s) => getStatus(s) === "PAID").length;
  const overdueCount = students.length - paidCount;

  const filteredStudents = useMemo(() => {
    const query = search.trim().toLowerCase();
    return students.filter((student) => {
      const matchesSearch =
        student.fullName.toLowerCase().includes(query);
      const matchesStatus =
        activeFilter === "ALL" || getStatus(student) === activeFilter;
      return matchesSearch && matchesStatus;
    });
  }, [students, search, activeFilter]);

  const filters: { label: string; value: StatusFilter; count: number }[] = [
    { label: "All", value: "ALL", count: students.length },
    { label: "Paid", value: "PAID", count: paidCount },
    { label: "Payment pending", value: "OVERDUE", count: overdueCount },
  ];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3.5">
        <motion.div
          layout
          className="ui-card rounded-2xl border-emerald-200/70 p-4"
        >
          <p className="text-xs font-semibold text-text-muted">Paid</p>
          <motion.p
            key={paidCount}
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-2 text-2xl font-bold tabular-nums text-emerald-700"
          >
            {paidCount}
          </motion.p>
        </motion.div>

        <motion.div
          layout
          className="ui-card rounded-2xl border-rose-200/70 p-4"
        >
          <p className="text-xs font-semibold text-text-muted">
            Payment pending
          </p>
          <motion.p
            key={overdueCount}
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-2 text-2xl font-bold tabular-nums text-rose-600"
          >
            {overdueCount}
          </motion.p>
        </motion.div>
      </div>

      <input
        type="search"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Search by student name..."
        className="ui-input w-full rounded-xl px-4 py-3 text-sm text-text-primary placeholder:text-text-muted/75"
      />

      <div className="ui-segment-track grid grid-cols-3 gap-1 rounded-xl p-1">
        {filters.map((filter) => (
          <button
            key={filter.value}
            type="button"
            onClick={() => setActiveFilter(filter.value)}
            className={`rounded-lg px-2 py-2 text-xs font-medium transition sm:text-sm ${
              activeFilter === filter.value
                ? "ui-segment-active font-semibold"
                : "text-text-muted hover:text-text-primary"
            }`}
          >
            {filter.label} ({filter.count})
          </button>
        ))}
      </div>

      <div className="ui-card overflow-hidden rounded-2xl">
        <div className="grid grid-cols-9 gap-2 border-b border-border bg-primary/[0.04] px-4 py-3.5 text-left text-[11px] font-semibold uppercase tracking-wider text-text-muted">
          <div className="col-span-4 text-left">Student</div>
          <div className="col-span-2 text-left">Status</div>
          <div className="col-span-3 text-left">Action</div>
        </div>

        <AnimatePresence mode="popLayout" initial={false}>
          {filteredStudents.length === 0 ? (
            <motion.div
              key="empty"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="px-4 py-10 text-center text-sm text-text-muted"
            >
              No course fee records found.
            </motion.div>
          ) : (
            filteredStudents.map((student) => {
              const isPaid = getStatus(student) === "PAID";
              return (
                <motion.div
                  layout
                  key={student.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, x: -12 }}
                  transition={{ duration: 0.2 }}
                  className="grid grid-cols-9 items-center gap-2 border-t border-border/70 px-4 py-4 transition-colors hover:bg-primary/[0.03]"
                >
                  <div className="col-span-4 min-w-0">
                    <p className="truncate text-xs font-semibold">{student.fullName}</p>
                  </div>
                  <div className="col-span-2">
                    {isPaid ? (
                      <span className="inline-flex rounded-full bg-green-100 px-2 py-1 text-[10px] font-bold text-green-800">
                        Paid
                      </span>
                    ) : (
                      <span className="inline-flex rounded-full bg-red-100 px-2 py-1 text-[10px] font-bold text-red-700">
                        Pending · {student.overdueMonths}M
                      </span>
                    )}
                  </div>
                  <div className="col-span-3 text-left">
                    {!isPaid ? (
                      <button
                        type="button"
                        onClick={() => onMarkPaid(student)}
                        className="rounded-lg border border-primary px-2 py-2 text-[10px] font-bold text-primary transition hover:bg-primary hover:text-white"
                      >
                        Mark Paid
                      </button>
                    ) : (
                      <span className="text-[10px] font-medium text-text-muted">Paid</span>
                    )}
                  </div>
                </motion.div>
              );
            })
          )}
        </AnimatePresence>
      </div>

      <p className="text-xs text-text-muted">
        Showing {filteredStudents.length} of {students.length} students
      </p>
    </div>
  );
}
