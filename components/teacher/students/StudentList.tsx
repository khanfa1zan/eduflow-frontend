"use client";

import { useEffect, useMemo, useState } from "react";
import { AnimatePresence } from "framer-motion";
import {
  ChevronLeft,
  ChevronRight,
  Eye,
  Pencil,
  QrCode,
  Search,
  Trash2,
} from "lucide-react";
import type { Student } from "@/components/teacher/students/StudentScreen";
import StudentDetailsModal from "@/components/superAdmin/students/StudentDetailsModal";
import DeleteStudentModal from "@/components/teacher/students/DeleteStudentModal";
import AddStudentModal, {
  type AddStudentData,
} from "@/components/teacher/students/AddStudentModal";
import EditStudentModal from "@/components/teacher/students/EditStudentModal";
import StudentPhotoAvatar from "@/components/teacher/students/StudentPhotoAvatar";
import StudentQRModal from "@/components/teacher/students/StudentQRModal";
import { useLanguage } from "@/providers/LanguageProvider";

interface StudentListProps {
  students: Student[];
  search: string;
  onSearchChange: (value: string) => void;
  onAddStudent: (
    data: AddStudentData,
    onProgress?: (statusText: string) => void,
  ) => Promise<void>;
  onEditStudent: (student: Student) => Promise<void>;
  onDeleteStudent: (studentId: number) => Promise<void>;
  displayMode?: "teacher" | "superAdmin";
  batchName?: string;
  totalCount?: number;
}

export default function StudentList({
  students,
  search,
  onSearchChange,
  onAddStudent,
  onEditStudent,
  onDeleteStudent,
  displayMode = "teacher",
  batchName,
  totalCount,
}: StudentListProps) {
  const { t } = useLanguage();
  const resolvedTotalCount = totalCount ?? students.length;
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [qrStudent, setQrStudent] = useState<Student | null>(null);
  const [detailsStudent, setDetailsStudent] = useState<Student | null>(null);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [deletingStudent, setDeletingStudent] = useState<Student | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);

  const PAGE_SIZE = 10;
  const totalPages = Math.max(1, Math.ceil(students.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);

  useEffect(() => {
    setCurrentPage(1);
  }, [search]);

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const paginatedStudents = useMemo(() => {
    const startIndex = (safePage - 1) * PAGE_SIZE;
    return students.slice(startIndex, startIndex + PAGE_SIZE);
  }, [students, safePage]);

  const startItem = students.length === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1;
  const endItem = Math.min(safePage * PAGE_SIZE, students.length);

  const isSuperAdmin = displayMode === "superAdmin";

  async function handleAddStudent(
    data: AddStudentData,
    onProgress?: (statusText: string) => void,
  ) {
    await onAddStudent(data, onProgress);
    setIsAddModalOpen(false);
  }

  async function handleDeleteStudent(studentId: number) {
    try {
      setDeleting(true);
      await onDeleteStudent(studentId);
      setDeletingStudent(null);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-4">
      {/* Search + Add Student toolbar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative min-w-0 flex-1">
          <Search
            size={16}
            className="pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2 text-text-muted"
          />

          <input
            type="search"
            value={search}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder={t.studentsPage.searchPlaceholder}
            className="ui-input h-11 w-full rounded-xl pe-4 ps-10 text-sm font-normal text-text-primary placeholder:text-text-muted/75"
          />
        </div>

        <button
          type="button"
          onClick={() => setIsAddModalOpen(true)}
          className="ui-btn-primary h-11 shrink-0 whitespace-nowrap rounded-xl px-5 text-sm font-medium"
        >
          {t.studentsPage.addStudent}
        </button>
      </div>

      <div className="flex items-center justify-between px-1">
        <p className="text-xs font-normal text-text-muted">
          {t.studentsPage.scrollHint}
        </p>
      </div>

      {/* Student Table */}
      <div className="ui-card overflow-hidden rounded-2xl">
        {students.length === 0 ? (
          <div className="px-4 py-12 text-center">
            <p className="text-sm font-semibold text-text-primary">
              {t.studentsPage.noStudentsFound}
            </p>
            <p className="mt-1 text-xs text-text-muted">
              {t.studentsPage.noStudentsHint}
            </p>
          </div>
        ) : (
          <div className="w-full overflow-x-auto">
            <table className="w-full min-w-[780px] text-left">
              <thead className="border-b border-border bg-primary/[0.04]">
                <tr className="text-[12px] font-semibold uppercase tracking-wider text-text-muted">
                  <th className="px-4 py-3.5 text-left">
                    {t.studentsPage.colStudentName}
                  </th>
                  <th className="px-3 py-3.5 text-left">
                    {t.studentsPage.colFormNo}
                  </th>
                  <th className="px-3 py-3.5 text-left">
                    {t.studentsPage.colAddress}
                  </th>
                  <th className="px-3 py-3.5 text-left">
                    {t.studentsPage.colPhone}
                  </th>
                  <th className="px-4 py-3.5 text-left">
                    {t.studentsPage.colAction}
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-border/70">
                {paginatedStudents.map((student) => (
                  <tr
                    key={student.id}
                    onClick={
                      isSuperAdmin
                        ? () => setDetailsStudent(student)
                        : undefined
                    }
                    className={`transition-colors hover:bg-primary/[0.035] ${
                      isSuperAdmin ? "cursor-pointer" : ""
                    }`}
                  >
                    <td className="px-3 py-4">
                      <div className="flex items-center gap-2.5">
                        <StudentPhotoAvatar
                          studentId={student.id}
                          fullName={student.fullName}
                          size="sm"
                          className="border border-border"
                        />

                        <div>
                          {isSuperAdmin ? (
                            <button
                              type="button"
                              onClick={(event) => {
                                event.stopPropagation();
                                setDetailsStudent(student);
                              }}
                              title={t.studentsPage.clickRowHint}
                              className="text-start text-sm font-semibold text-text-primary transition hover:text-primary"
                            >
                              {student.fullName}
                            </button>
                          ) : (
                            <p className="text-sm font-semibold text-text-primary">
                              {student.fullName}
                            </p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-4">
                      <span className="rounded-md  px-2.5 py-1 text-xs font-semibold text-text-primary">
                        {student.formNumber}
                      </span>
                    </td>

                    <td className="px-3 py-4 text-sm text-text-secondary">
                      {student.address}
                    </td>

                    <td
                      dir="ltr"
                      className="px-3 py-4 text-start text-sm whitespace-nowrap"
                    >
                      {student.parentWhatsApp}
                    </td>

                    <td
                      className="px-4 py-4"
                      onClick={(event) => event.stopPropagation()}
                    >
                      <div className="flex items-center justify-start gap-2">
                        <button
                          type="button"
                          onClick={() => setDetailsStudent(student)}
                          title={t.studentsPage.viewDetailsTitle}
                          aria-label={`${t.studentsPage.viewDetailsTitle}: ${student.fullName}`}
                          className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-50 text-blue-600 transition hover:bg-blue-100"
                        >
                          <Eye size={14} />
                        </button>

                        <button
                          type="button"
                          onClick={() => setQrStudent(student)}
                          title={t.studentsPage.viewQrTitle}
                          aria-label={`${t.studentsPage.viewQrTitle}: ${student.fullName}`}
                          className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-50 text-primary transition hover:bg-primary-light"
                        >
                          <QrCode size={14} />
                        </button>

                        <button
                          type="button"
                          onClick={() => setEditingStudent(student)}
                          title={t.studentsPage.editStudentTitle}
                          aria-label={`${t.studentsPage.editStudentTitle}: ${student.fullName}`}
                          className="flex h-8 w-8 items-center justify-center rounded-full bg-primary-light text-primary transition hover:opacity-85"
                        >
                          <Pencil size={14} />
                        </button>

                        <button
                          type="button"
                          onClick={() => setDeletingStudent(student)}
                          title={t.studentsPage.deleteStudentTitle}
                          aria-label={`${t.studentsPage.deleteStudentTitle}: ${student.fullName}`}
                          className="flex h-8 w-8 items-center justify-center rounded-full bg-red-100 text-red-600 transition hover:bg-red-200"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Pagination (Students page only) */}
      {students.length > 0 && (
        <div className="ui-card flex flex-col items-center justify-between gap-3 rounded-xl px-4 py-3 sm:flex-row">
          <p className="text-xs font-normal text-text-muted">
            Showing{" "}
            <span className="font-medium tabular-nums text-text-primary">
              {startItem}–{endItem}
            </span>{" "}
            of{" "}
            <span className="font-medium tabular-nums text-text-primary">
              {students.length}
            </span>{" "}
            students
          </p>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
              disabled={safePage <= 1}
              aria-label="Previous page"
              className="inline-flex h-9 items-center gap-1 rounded-lg border border-border bg-surface px-3 text-xs font-medium text-text-secondary transition hover:border-primary/40 hover:text-primary disabled:opacity-45"
            >
              <ChevronLeft size={14} />
              Previous
            </button>

            <span className="px-2 text-xs font-medium tabular-nums text-text-primary">
              Page {safePage} of {totalPages}
            </span>

            <button
              type="button"
              onClick={() =>
                setCurrentPage((page) => Math.min(totalPages, page + 1))
              }
              disabled={safePage >= totalPages}
              aria-label="Next page"
              className="inline-flex h-9 items-center gap-1 rounded-lg border border-border bg-surface px-3 text-xs font-medium text-text-secondary transition hover:border-primary/40 hover:text-primary disabled:opacity-45"
            >
              Next
              <ChevronRight size={14} />
            </button>
          </div>
        </div>
      )}

      <AddStudentModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onSubmit={handleAddStudent}
      />

      <EditStudentModal
        student={editingStudent}
        onClose={() => setEditingStudent(null)}
        onSave={async (updatedStudent) => {
          await onEditStudent(updatedStudent);
          setEditingStudent(null);
        }}
      />

      <AnimatePresence>
      {qrStudent && (
        <StudentQRModal
          key={`student-qr-${qrStudent.id}`}
          qrToken={qrStudent.qrToken}
          studentName={qrStudent.fullName}
          onClose={() => setQrStudent(null)}
        />
      )}
      </AnimatePresence>

      <AnimatePresence>
      {detailsStudent && (
        <StudentDetailsModal
          key={`student-details-${detailsStudent.id}`}
          student={detailsStudent}
          batchName={batchName}
          onClose={() => setDetailsStudent(null)}
        />
      )}
      </AnimatePresence>

      <AnimatePresence>
      {deletingStudent && (
        <DeleteStudentModal
          key={`delete-student-${deletingStudent.id}`}
          student={deletingStudent}
          onClose={() => {
            if (!deleting) setDeletingStudent(null);
          }}
          onConfirm={handleDeleteStudent}
        />
      )}
      </AnimatePresence>
    </div>
  );
}
