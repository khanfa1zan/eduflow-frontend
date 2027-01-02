"use client";

import { useCallback, useEffect, useState } from "react";
import { AnimatePresence } from "framer-motion";
import { CalendarDays, Users, Pencil, Search } from "lucide-react";
import { apiRequest, ApiError } from "@/lib/api/api-client";
import { SUNDAY_HOLIDAY_MESSAGE } from "@/components/ui/AttendanceDatePicker";
import { speakAttendanceConfirmation } from "@/lib/speech/attendanceVoice";
import LoadingButton from "@/components/ui/LoadingButton";
import { ModalOverlay, ModalPanel } from "@/components/ui/ModalShell";
import { useScrollLock } from "@/hooks/useScrollLock";
import {
  CardSkeleton,
  LoadingReveal,
  TableSkeleton,
} from "@/components/ui/Skeleton";
import { useLanguage } from "@/providers/LanguageProvider";
import { useToast } from "@/providers/ToastProvider";
import {
  DRESS_CODE_OPTIONS,
  formatDressCodeIssue,
} from "@/lib/constants/dressCode";
import EditAttendanceModal, {
  type EditStudent,
} from "@/components/teacher/attendance/EditAttendanceModal";

type AttendanceStatus = "PRESENT" | "ABSENT" | null;
type Gender = "BOY" | "GIRL";

interface StudentResponse {
  id: number;
  fullName: string;
  gender: Gender;
  isActive: boolean;
}

interface AttendanceResponse {
  id: number;
  studentId: number;
  studentName: string;
  gender: Gender;
  batchId: number;
  attendanceDate: string;
  status: "PRESENT" | "ABSENT";
  uniformIssues: string[];
  markedVia: string;
  markedAt: string;
}

interface Student {
  id: number;
  name: string;
  gender: Gender;
  status: AttendanceStatus;
  uniformIssues: string[];
  alreadyMarked: boolean;
}

interface MarkAttendanceProps {
  batchId: number;
  teacherMarked?: boolean;
  checkingTeacherAttendance?: boolean;
  onRequireTeacherAttendance?: () => void;
}

function getLocalDate(date?: Date) {
  const today = date ?? new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function isSunday(date: string): boolean {
  return new Date(`${date}T00:00:00`).getDay() === 0;
}

export default function MarkAttendance({
  batchId,
  teacherMarked = true,
  checkingTeacherAttendance = false,
  onRequireTeacherAttendance,
}: MarkAttendanceProps) {
  const { t } = useLanguage();
  const { showToast } = useToast();

  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [search, setSearch] = useState("");

  // Uniform popup for new submissions
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [selectedIssues, setSelectedIssues] = useState<string[]>([]);

  // Edit modal
  const [editModalOpen, setEditModalOpen] = useState(false);
  useScrollLock(Boolean(selectedStudent));

  const [formattedDate, setFormattedDate] = useState("");
  const [formattedDay, setFormattedDay] = useState("");

  const today = getLocalDate();
  const holiday = isSunday(today);

  const loadAttendance = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      setSuccess("");

      const targetDate = getLocalDate();

      const [studentData, attendanceData] = await Promise.all([
        apiRequest<StudentResponse[]>(`/api/students/batch/${batchId}`),
        apiRequest<AttendanceResponse[]>(
          `/api/attendance?batchId=${batchId}&date=${targetDate}`,
        ),
      ]);

      const attendanceMap = new Map(
        attendanceData.map((record) => [record.studentId, record]),
      );

      const mappedStudents: Student[] = studentData
        .filter((student) => student.isActive)
        .map((student) => {
          const attendance = attendanceMap.get(student.id);
          return {
            id: student.id,
            name: student.fullName,
            gender: student.gender,
            status: attendance?.status ?? null,
            uniformIssues: attendance?.uniformIssues ?? [],
            alreadyMarked: Boolean(attendance),
          };
        });

      setStudents(mappedStudents);

      const locale = "en-GB";
      const dateObj = new Date();

      setFormattedDate(
        dateObj.toLocaleDateString(locale, {
          day: "numeric",
          month: "long",
          year: "numeric",
        }),
      );
      setFormattedDay(
        dateObj.toLocaleDateString("en-US", {
          weekday: "long",
        }),
      );
    } catch {
      setError(t.attendancePage.failedLoadAttendance);
    } finally {
      setLoading(false);
    }
  }, [batchId, t.attendancePage.failedLoadAttendance]);

  useEffect(() => {
    void loadAttendance();
  }, [loadAttendance]);

  // Build the EditStudent list from currently-marked students
  const editStudents: EditStudent[] = students
    .filter((s) => s.alreadyMarked && s.status !== null)
    .map((s) => ({
      id: s.id,
      name: s.name,
      gender: s.gender,
      status: s.status as "PRESENT" | "ABSENT",
      uniformIssues: s.uniformIssues,
      originalStatus: s.status as "PRESENT" | "ABSENT",
      originalUniformIssues: s.uniformIssues,
      hasExistingRecord: true,
    }));

  const hasSubmittedAttendance = students.some((s) => s.alreadyMarked);

  function updateStatus(id: number, status: AttendanceStatus) {
    if (holiday) return;
    setStudents((current) =>
      current.map((student) =>
        student.id === id && !student.alreadyMarked
          ? {
              ...student,
              status,
              uniformIssues: status === "ABSENT" ? [] : student.uniformIssues,
            }
          : student,
      ),
    );
  }

  function openUniformPopup(student: Student) {
    if (student.alreadyMarked || holiday) return;
    setSelectedStudent(student);
    setSelectedIssues(student.uniformIssues);
  }

  function toggleUniformItem(item: string) {
    setSelectedIssues((current) =>
      current.includes(item)
        ? current.filter((issue) => issue !== item)
        : [...current, item],
    );
  }

  function saveUniformIssues() {
    if (!selectedStudent) return;
    setStudents((current) =>
      current.map((student) =>
        student.id === selectedStudent.id && !student.alreadyMarked
          ? { ...student, status: "PRESENT", uniformIssues: selectedIssues }
          : student,
      ),
    );
    setSelectedStudent(null);
    setSelectedIssues([]);
  }

  async function submitAttendance() {
    if (holiday) {
      setError(SUNDAY_HOLIDAY_MESSAGE);
      showToast({
        variant: "error",
        title: t.attendancePage.legendHoliday,
        description: SUNDAY_HOLIDAY_MESSAGE,
      });
      return;
    }

    if (!checkingTeacherAttendance && !teacherMarked) {
      setError(t.attendancePage.pleaseMarkYourAttendanceFirst);
      onRequireTeacherAttendance?.();
      return;
    }

    const pendingStudents = students.filter((s) => !s.alreadyMarked);

    if (pendingStudents.length === 0) {
      setError(t.attendancePage.alreadySubmittedError);
      return;
    }

    const unmarked = pendingStudents.filter((s) => s.status === null);
    if (unmarked.length > 0) {
      const validationMessage = `Please mark attendance for all students. Remaining: ${unmarked.length}`;
      setError(validationMessage);
      showToast({
        variant: "error",
        title: validationMessage,
        position: "bottom-center",
      });
      return;
    }

    try {
      setSubmitting(true);
      setError("");
      setSuccess("");

      const response = await apiRequest<AttendanceResponse[]>(
        "/api/attendance",
        {
          method: "POST",
          body: JSON.stringify({
            batchId,
            attendanceDate: getLocalDate(),
            students: pendingStudents.map((student) => ({
              studentId: student.id,
              status: student.status,
              uniformIssues:
                student.status === "PRESENT" ? student.uniformIssues : [],
            })),
          }),
        },
      );

      const savedAttendance = new Map(
        response.map((record) => [record.studentId, record]),
      );

      setStudents((current) =>
        current.map((student) => {
          const saved = savedAttendance.get(student.id);
          if (!saved) return student;
          return {
            ...student,
            status: saved.status,
            uniformIssues: saved.uniformIssues ?? [],
            alreadyMarked: true,
          };
        }),
      );

      setSuccess(t.attendancePage.attendanceSubmittedSuccess);
      showToast({
        variant: "success",
        title: t.attendancePage.attendanceSubmittedToastTitle,
        description: `${t.attendancePage.attendanceSubmittedToastDescPrefix} ${pendingStudents.length}`,
      });
      speakAttendanceConfirmation("STUDENT");
    } catch (err) {
      let message: string = t.attendancePage.unableToSubmitAttendance;
      if (err instanceof ApiError) {
        const data = err.data as { message?: string } | null;
        message = data?.message ?? message;
      }
      setError(message);
      showToast({
        variant: "error",
        title: t.attendancePage.attendanceSubmitFailedTitle,
        description: message,
      });
    } finally {
      setSubmitting(false);
    }
  }

  const filteredStudents = students.filter((student) =>
    student.name.toLowerCase().includes(search.toLowerCase()),
  );

  const pendingCount = students.filter((s) => !s.alreadyMarked).length;

  if (loading) {
    return (
      <div className="space-y-4">
        <CardSkeleton lines={2} />
        <TableSkeleton
          rows={5}
          columns={4}
          label={t.attendancePage.loadingStudentsAttendance}
        />
      </div>
    );
  }

  if (error && students.length === 0) {
    return (
      <div className="rounded-2xl border border-border bg-surface p-6 text-center">
        <p className="text-sm text-red-600">{error}</p>
        <button
          onClick={() => void loadAttendance()}
          className="mt-4 rounded-xl bg-primary px-5 py-2 text-sm font-semibold text-white"
        >
          {t.common.retry}
        </button>
      </div>
    );
  }

  return (
    <LoadingReveal>
      <section className="space-y-4">
        {/* Date + stats */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="ui-card flex items-center gap-3.5 rounded-2xl p-4">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary-light text-primary">
              <CalendarDays size={20} />
            </span>
            <div>
              <p className="text-[11px] font-medium uppercase tracking-wide text-text-muted">
                {t.attendancePage.todaysDateDay}
              </p>
              <h2 className="font-heading mt-0.5 text-base font-semibold text-text-primary">
                {formattedDate}
              </h2>
              <p className="text-xs font-medium text-primary">{formattedDay}</p>
            </div>
          </div>

          <div className="ui-card grid grid-cols-3 gap-2 rounded-2xl p-3">
            <div className="flex flex-col justify-center rounded-xl bg-surface-muted/70 px-3 py-2.5">
              <p className="flex items-center gap-1 text-[11px] font-medium text-text-muted">
                <Users size={12} className="text-primary" />
                {t.attendancePage.totalStudentsMetric}
              </p>
              <p className="mt-1 text-xl font-semibold tabular-nums text-text-primary">
                {students.length}
              </p>
            </div>
            <div className="flex flex-col justify-center rounded-xl bg-emerald-50/80 px-3 py-2.5">
              <p className="text-[11px] font-medium text-primary-dark">
                {t.attendancePage.presentMetric}
              </p>
              <p className="mt-1 text-xl font-semibold tabular-nums text-primary">
                {students.filter((s) => s.alreadyMarked && s.status === "PRESENT").length}
              </p>
            </div>
            <div className="flex flex-col justify-center rounded-xl bg-rose-50/80 px-3 py-2.5">
              <p className="text-[11px] font-medium text-rose-700">
                {t.attendancePage.absentMetric}
              </p>
              <p className="mt-1 text-xl font-semibold tabular-nums text-rose-600">
                {students.filter((s) => s.alreadyMarked && s.status === "ABSENT").length}
              </p>
            </div>
          </div>
        </div>

        {holiday && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm font-medium text-amber-800">
            {SUNDAY_HOLIDAY_MESSAGE}
          </div>
        )}

        {error && (
          <p className="rounded-xl bg-red-50 p-3 text-sm text-red-600">
            {error}
          </p>
        )}

        {success && (
          <p className="rounded-xl bg-green-50 p-3 text-sm text-green-700">
            {success}
          </p>
        )}

        {/* Search + Edit Today's Attendance button — matching View Attendance layout */}
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:gap-4">
          <div className="relative w-full lg:flex-1 lg:min-w-0">
            <Search
              size={16}
              className="pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2 text-text-muted"
            />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={t.attendancePage.searchStudentPlaceholder}
              className="ui-input h-11 w-full rounded-xl pe-4 ps-10 text-[14px] font-normal placeholder:text-text-muted/75"
            />
          </div>

          <button
            type="button"
            onClick={() => setEditModalOpen(true)}
            disabled={!hasSubmittedAttendance || holiday}
            className="att-glass-action-btn flex h-11 w-full shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl px-4 text-[14px] font-semibold disabled:cursor-not-allowed disabled:opacity-50 lg:w-[28%] lg:min-w-[230px]"
          >
            <Pencil size={15} />
            {t.attendancePage.editTodayAttendance}
          </button>
        </div>

        {/* Attendance table */}
        <div className="ui-card overflow-x-auto rounded-2xl">
          <table className="w-full min-w-[390px] text-start sm:min-w-full">
            <thead className="bg-[#F0FAF5]">
              <tr className="text-xs font-semibold">
                <th className="sticky start-0 z-10 w-[145px] min-w-[145px] max-w-[165px] border-e border-border bg-[#F0FAF5] px-3 py-5 sm:w-auto sm:max-w-none">
                  {t.attendancePage.colName}
                </th>
                <th className="w-[72px] min-w-[72px] px-2 py-5 text-left text-primary sm:w-auto">
                  {t.attendancePage.colPresent}
                </th>
                <th className="w-[72px] min-w-[72px] px-2 py-5 text-left text-rose-600 sm:w-auto">
                  {t.attendancePage.colAbsent}
                </th>
                <th className="min-w-[100px] px-2 py-5 text-left text-amber-700 sm:w-auto">
                  {t.attendancePage.colUniformIssue}
                </th>
              </tr>
            </thead>

            <tbody>
              {filteredStudents.map((student) => (
                <tr key={student.id} className="border-t border-border">
                  <td className="sticky start-0 z-10 w-[145px] min-w-[145px] max-w-[165px] border-e border-border bg-surface px-3 py-4 sm:w-auto sm:max-w-none">
                    <p className="text-sm font-semibold">{student.name}</p>
                    {student.uniformIssues.length > 0 && (
                      <p className="mt-1 text-[10px] font-semibold text-amber-700">
                        {t.attendancePage.missingPrefix}{" "}
                        {student.uniformIssues
                          .map(formatDressCodeIssue)
                          .join(", ")}
                      </p>
                    )}
                    {student.alreadyMarked && (
                      <p className="mt-1 text-[10px] font-semibold text-text-muted">
                        {t.attendancePage.alreadySubmitted}
                      </p>
                    )}
                  </td>

                  <td className="px-2 py-4 text-center">
                    <button
                      disabled={holiday || student.alreadyMarked}
                      onClick={() => updateStatus(student.id, "PRESENT")}
                      aria-label={`Mark ${student.name} present`}
                      className={`size-9 rounded-xl border-2 text-lg font-semibold ${
                        student.status === "PRESENT"
                          ? "border-primary bg-primary text-white"
                          : "border-slate-200 bg-white"
                      } disabled:cursor-not-allowed disabled:opacity-70`}
                    >
                      {student.status === "PRESENT" ? "✓" : ""}
                    </button>
                  </td>

                  <td className="px-2 py-4 text-center">
                    <button
                      disabled={holiday || student.alreadyMarked}
                      onClick={() => updateStatus(student.id, "ABSENT")}
                      aria-label={`Mark ${student.name} absent`}
                      className={`size-9 rounded-xl border-2 text-lg font-semibold ${
                        student.status === "ABSENT"
                          ? "border-rose-600 bg-rose-600 text-white"
                          : "border-slate-200 bg-white"
                      } disabled:cursor-not-allowed disabled:opacity-70`}
                    >
                      {student.status === "ABSENT" ? "×" : ""}
                    </button>
                  </td>

                  <td className="px-2 py-4 text-center">
                    <button
                      disabled={
                        holiday ||
                        student.status === "ABSENT" ||
                        student.alreadyMarked
                      }
                      onClick={() => openUniformPopup(student)}
                      aria-label={`Select dress code issues for ${student.name}`}
                      className={`size-9 rounded-xl border-2 text-lg ${
                        student.uniformIssues.length > 0
                          ? "border-amber-500 bg-amber-500 text-white"
                          : "border-slate-200 bg-white"
                      } disabled:cursor-not-allowed disabled:opacity-50`}
                    >
                      {student.uniformIssues.length > 0 ? "✓" : "+"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {filteredStudents.length === 0 && (
            <p className="p-6 text-center text-sm text-text-muted">
              {t.studentsPage.noStudentsFound}
            </p>
          )}
        </div>

        {/* Submit button */}
        <LoadingButton
          type="button"
          onClick={submitAttendance}
          isLoading={submitting}
          loadingText={t.common.submitting}
          disabled={holiday || pendingCount === 0}
          className="ui-btn-primary w-full rounded-2xl px-4 py-4 text-base font-semibold disabled:opacity-50"
        >
          {holiday
            ? t.attendancePage.sundayUnavailableButton
            : pendingCount === 0
              ? `✓ ${t.attendancePage.attendanceAlreadySubmitted}`
              : `✓ ${t.attendancePage.submitBatchAttendance}`}
        </LoadingButton>

        {/* Uniform popup for new (un-submitted) students */}
        <AnimatePresence>
        {selectedStudent && (
          <ModalOverlay
            key="teacher-uniform-dialog"
            className="fixed inset-0 z-[100] flex items-center justify-center p-4"
            onBackdropClick={() => setSelectedStudent(null)}
          >
            <ModalPanel
              ariaLabel={t.attendancePage.uniformModalTitle}
              className="ui-elevated w-full max-w-md rounded-3xl p-6"
            >
              <div className="flex items-start justify-between">
                <div>
                  <h2 className="font-heading text-lg font-semibold">
                    {t.attendancePage.uniformModalTitle}
                  </h2>
                  <p className="mt-1 text-sm text-text-secondary">
                    {selectedStudent.name}
                  </p>
                </div>
                <button
                  onClick={() => setSelectedStudent(null)}
                  className="text-xl text-text-muted"
                  aria-label={t.common.close}
                >
                  ×
                </button>
              </div>

              <p className="mb-3 mt-5 text-sm font-semibold">
                {t.attendancePage.selectMissingUniform}
              </p>

              <div className="space-y-3">
                {DRESS_CODE_OPTIONS.map((option) => (
                  <label
                    key={option.value}
                    className="flex cursor-pointer items-center gap-3 rounded-xl border border-border p-3"
                  >
                    <input
                      type="checkbox"
                      checked={selectedIssues.includes(option.value)}
                      onChange={() => toggleUniformItem(option.value)}
                      className="size-4 accent-[#0F5A3E]"
                    />
                    <span className="text-sm font-medium">{option.label}</span>
                  </label>
                ))}
              </div>

              <div className="mt-6 flex gap-3">
                <button
                  onClick={() => {
                    setSelectedStudent(null);
                    setSelectedIssues([]);
                  }}
                  className="flex-1 rounded-xl border border-border py-3 text-sm font-semibold"
                >
                  {t.common.cancel}
                </button>
                <button
                  onClick={saveUniformIssues}
                  className="flex-1 rounded-xl bg-primary py-3 text-sm font-semibold text-white"
                >
                  {t.common.save}
                </button>
              </div>
            </ModalPanel>
          </ModalOverlay>
        )}
        </AnimatePresence>

        {/* Edit Attendance Modal */}
        <AnimatePresence>
        {editModalOpen && (
          <EditAttendanceModal
            key="mark-attendance-edit-modal"
            batchId={batchId}
            date={today}
            students={editStudents}
            onClose={() => setEditModalOpen(false)}
            onSaved={() => {
              setEditModalOpen(false);
              void loadAttendance();
            }}
          />
        )}
        </AnimatePresence>
      </section>
    </LoadingReveal>
  );
}
