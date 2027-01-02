
"use client";

import { useScrollLock } from "@/hooks/useScrollLock";
import { ModalOverlay, ModalPanel } from "@/components/ui/ModalShell";
import type { Student } from "@/components/teacher/students/StudentScreen";
import StudentPhotoAvatar from "@/components/teacher/students/StudentPhotoAvatar";

interface StudentSuccessModalProps {
  student: Student;
  onClose: () => void;
}

export default function StudentSuccessModal({
  student,
  onClose,
}: StudentSuccessModalProps) {
  useScrollLock(true);
  return (
    <ModalOverlay
      className="fixed inset-0 z-[120] flex items-center justify-center overflow-y-auto p-4"
      backdropClassName="bg-slate-950/35 backdrop-blur-sm"
      onBackdropClick={onClose}
    >
      <ModalPanel className="ui-elevated my-auto w-full max-w-sm space-y-5 rounded-3xl p-6">
          <div className="flex flex-col items-center text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary-light text-3xl font-bold text-primary">
              ✓
            </div>

            <h2 className="mt-4 text-lg font-bold text-primary">
              Student Added Successfully
            </h2>

            <p className="mt-2 text-sm text-text-muted">
              {student.fullName} has been added to the course batch.
            </p>
          </div>

          <div className="space-y-4 rounded-xl bg-surface-muted p-4">
            <div className="flex items-center gap-3">
              <StudentPhotoAvatar
                studentId={student.id}
                fullName={student.fullName}
                size="md"
              />

              <div>
                <p className="font-semibold">{student.fullName}</p>
                <p className="text-xs text-text-muted">New Enrollment</p>
              </div>
            </div>

            <div className="space-y-3 border-t border-border pt-3 text-sm">
              <div className="flex justify-between gap-3">
                <span className="text-text-muted">Guardian WhatsApp</span>
                <span dir="ltr" className="font-semibold">
                  {student.parentWhatsApp}
                </span>
              </div>

              <div className="flex justify-between gap-3">
                <span className="text-text-muted">Gender</span>
                <span className="font-semibold">
                  {student.gender === "BOY" ? "Boy" : "Girl"}
                </span>
              </div>

              <div className="flex justify-between gap-3">
                <span className="text-text-muted">Address</span>
                <span className="max-w-[60%] text-right font-semibold">
                  {student.address}
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="ui-btn-primary w-full rounded-xl py-3 text-sm font-semibold"
          >
            Done & View All Students
          </button>
      </ModalPanel>
    </ModalOverlay>
  );
}
