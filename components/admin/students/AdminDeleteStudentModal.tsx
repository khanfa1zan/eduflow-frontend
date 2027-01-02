"use client";

import { useState } from "react";
import LoadingButton from "@/components/ui/LoadingButton";
import { useScrollLock } from "@/hooks/useScrollLock";
import { ModalOverlay, ModalPanel } from "@/components/ui/ModalShell";
import { useLanguage } from "@/providers/LanguageProvider";

interface AdminDeleteStudentModalProps {
  studentName: string;
  onClose: () => void;
  onConfirm: () => Promise<void>;
}

export default function AdminDeleteStudentModal({
  studentName,
  onClose,
  onConfirm,
}: AdminDeleteStudentModalProps) {
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState("");
  const { t } = useLanguage();
  useScrollLock(true);

  async function handleConfirm() {
    setIsDeleting(true);
    setError("");
    try {
      await onConfirm();
    } catch (err) {
      setError(err instanceof Error ? err.message : t.studentsPage.failedDeleteStudent);
      setIsDeleting(false);
    }
  }

  return (
    <ModalOverlay
      className="fixed inset-0 z-[100] flex items-center justify-center p-4"
      onBackdropClick={() => !isDeleting && onClose()}
    >
      <ModalPanel role="alertdialog" className="ui-elevated w-full max-w-sm rounded-3xl p-6">
        <h2 className="text-lg font-bold">{t.studentsPage.deleteStudentTitle}</h2>

        <p className="mt-3 text-sm text-text-secondary">
          {t.studentsPage.deleteStudentConfirmPrefix}{" "}
          <span className="font-semibold">{studentName}</span>{" "}
          {t.studentsPage.deleteStudentConfirmSuffix}
        </p>

        {error && (
          <p className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-600">
            {error}
          </p>
        )}

        <div className="mt-5 flex gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={isDeleting}
            className="flex-1 rounded-xl border border-border py-3 text-sm font-semibold disabled:opacity-50"
          >
            {t.common.cancel}
          </button>

          <LoadingButton
            type="button"
            isLoading={isDeleting}
            loadingText={t.common.deleting}
            onClick={handleConfirm}
            className="flex-1 rounded-xl bg-red-600 py-3 text-sm font-semibold text-white disabled:opacity-60"
          >
            {t.common.delete}
          </LoadingButton>
        </div>
      </ModalPanel>
    </ModalOverlay>
  );
}
