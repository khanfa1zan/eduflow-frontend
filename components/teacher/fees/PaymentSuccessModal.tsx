
"use client";

import { useScrollLock } from "@/hooks/useScrollLock";
import { ModalOverlay, ModalPanel } from "@/components/ui/ModalShell";

interface PaymentSuccessModalProps {
  studentName: string;
  amountPaid: number;
  paidMonths: string[];
  remainingAmount: number;
  onClose: () => void;
}

export default function PaymentSuccessModal({
  studentName,
  amountPaid,
  paidMonths,
  remainingAmount,
  onClose,
}: PaymentSuccessModalProps) {
  useScrollLock(true);
  const paymentDate = new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date());

  return (
    <ModalOverlay className="fixed inset-0 z-[110] flex items-end justify-center sm:items-center sm:p-4">
      <ModalPanel className="ui-elevated w-full max-w-md rounded-t-3xl p-6 sm:rounded-3xl">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-green-100 text-3xl text-green-700">
          ✓
        </div>

        <div className="mt-4 text-center">
          <h2 className="font-heading text-xl font-semibold">Payment Recorded</h2>
          <p className="mt-1 text-sm text-text-muted">
            Course fee payment recorded for {studentName}
          </p>
        </div>

        <div className="mt-6 rounded-xl bg-surface-muted p-4">
          <p className="text-center text-xs font-medium text-text-muted">
            Amount Received
          </p>

          <p className="mt-1 text-center text-3xl font-semibold text-primary">
            ₹{amountPaid}
          </p>

          <div className="mt-4 space-y-3 border-t border-border pt-4 text-sm">
            <div className="flex justify-between gap-3">
              <span className="text-text-muted">Payment Date</span>
              <span className="font-medium">{paymentDate}</span>
            </div>

            <div>
              <p className="text-text-muted">Paid Months</p>
              <p className="mt-1 font-medium">{paidMonths.join(", ")}</p>
            </div>

            <div className="flex justify-between gap-3 border-t border-border pt-3">
              <span className="text-text-muted">Remaining Pending</span>
              <span className="font-semibold text-red-600">
                ₹{remainingAmount}
              </span>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="ui-btn-primary mt-5 w-full rounded-xl py-3 text-sm font-semibold"
        >
          Done
        </button>
      </ModalPanel>
    </ModalOverlay>
  );
}
