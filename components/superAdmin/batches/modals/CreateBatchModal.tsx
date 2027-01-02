"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { apiRequest } from "@/lib/api/api-client";
import { useScrollLock } from "@/hooks/useScrollLock";
import { ModalOverlay, ModalPanel } from "@/components/ui/ModalShell";
import LoadingButton from "@/components/ui/LoadingButton";
import CustomSelect from "@/components/ui/CustomSelect";
import { ListSkeleton } from "@/components/ui/Skeleton";
import { useToast } from "@/providers/ToastProvider";

interface BatchTeacher {
  id: number;
  fullName: string;
}

interface Batch {
  id: number;
  batchName: string;
  startTime: string;
  endTime: string;
  isActive: boolean;
  studentCount: number;
  teacher: BatchTeacher | null;
}

interface CreateBatchModalProps {
  onClose: () => void;
  onCreated: () => void | Promise<void>;
}

const initialForm = {
  batchName: "",
  startTime: "",
  endTime: "",
};

export default function CreateBatchModal({
  onClose,
  onCreated,
}: CreateBatchModalProps) {
  const { showToast } = useToast();
  useScrollLock(true);
  const [form, setForm] = useState(initialForm);
  const [teachers, setTeachers] = useState<BatchTeacher[]>([]);
  const [existingBatchNames, setExistingBatchNames] = useState<string[]>([]);
  const [selectedTeacherId, setSelectedTeacherId] = useState<number | null>(
    null,
  );
  const [teacherLoading, setTeacherLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [assignedBatches, setAssignedBatches] = useState<number[]>([]);

  useEffect(() => {
    async function fetchData() {
      try {
        const [teachersResult, batchesResult] = await Promise.all([
          apiRequest<BatchTeacher[]>("/api/users/teachers"),
          apiRequest<Batch[]>("/api/batches"),
        ]);
        setTeachers(teachersResult);
        setExistingBatchNames(
          batchesResult.map((batch) => batch.batchName.trim().toLowerCase()),
        );
        setAssignedBatches(
          batchesResult
            .filter((batch) => batch.teacher !== null)
            .map((batch) => batch.teacher!.id),
        );
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Failed to load instructors.",
        );
      } finally {
        setTeacherLoading(false);
      }
    }

    void fetchData();
  }, []);

  function handleTeacherChange(teacherId: number | null) {
    setSelectedTeacherId(teacherId);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    setError("");

    if (selectedTeacherId === null) {
      setError("Please select an instructor.");
      return;
    }

    if (
      existingBatchNames.includes(form.batchName.trim().toLowerCase())
    ) {
      setError(
        `A course batch named "${form.batchName.trim()}" already exists. Please choose a different name.`,
      );
      return;
    }

    if (form.startTime >= form.endTime) {
      setError("End time must be after start time.");
      return;
    }

    try {
      setSaving(true);

      await apiRequest<Batch>("/api/batches", {
        method: "POST",
        body: JSON.stringify({
          batchName: form.batchName.trim(),
          startTime: `${form.startTime}:00`,
          endTime: `${form.endTime}:00`,
          teacherId: selectedTeacherId,
        }),
      });

      showToast({
        variant: "success",
        title: "Course batch created",
        description: `${form.batchName.trim()} has been added.`,
      });

      await onCreated();
      onClose();
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to create course batch.";
      setError(message);
      showToast({
        variant: "error",
        title: "Unable to create course batch",
        description: message,
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <ModalOverlay
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      onBackdropClick={() => !saving && onClose()}
    >
      <ModalPanel className="ui-elevated max-h-[90vh] w-full max-w-md overflow-y-auto rounded-3xl p-6">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-lg font-bold text-text-primary">
            Create Course Batch
          </h2>

          <button
            type="button"
            disabled={saving}
            onClick={onClose}
            className="text-xl text-text-muted disabled:opacity-50"
            aria-label="Close modal"
          >
            ×
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-text-primary">
              Course Batch Name
            </label>
            <input
              required
              value={form.batchName}
              onChange={(event) =>
                setForm({ ...form, batchName: event.target.value })
              }
              placeholder="e.g. Full Stack Java Development — January 2027"
              className="h-11 w-full rounded-xl border border-border bg-background px-3 text-sm outline-none focus:border-primary"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-text-primary">
                Start Time
              </label>
              <input
                required
                type="time"
                value={form.startTime}
                onChange={(event) =>
                  setForm({ ...form, startTime: event.target.value })
                }
                className="h-11 w-full rounded-xl border border-border bg-background px-3 text-sm outline-none focus:border-primary"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-text-primary">
                End Time
              </label>
              <input
                required
                type="time"
                value={form.endTime}
                onChange={(event) =>
                  setForm({ ...form, endTime: event.target.value })
                }
                className="h-11 w-full rounded-xl border border-border bg-background px-3 text-sm outline-none focus:border-primary"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-text-primary">
              Assign Instructor
            </label>

            {teacherLoading ? (
              <div className="h-11 w-full animate-pulse rounded-xl border border-border bg-background" />
            ) : teachers.length === 0 ? (
              <p className="rounded-lg bg-background p-3 text-sm text-text-muted">
                No active instructors available.
              </p>
            ) : (
              <CustomSelect
                value={selectedTeacherId !== null ? String(selectedTeacherId) : ""}
                placeholder="Select an instructor"
                onChange={(value) =>
                  handleTeacherChange(value ? Number(value) : null)
                }
                options={[
                  { value: "", label: "Select an instructor" },
                  ...teachers.map((teacher) => ({
                    value: String(teacher.id),
                    label: teacher.fullName,
                  })),
                ]}
                ariaLabel="Select an instructor"
                triggerClassName="h-11 w-full rounded-xl px-3 text-sm"
              />
            )}
          </div>

          {error && (
            <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
              {error}
            </p>
          )}

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              disabled={saving}
              onClick={onClose}
              className="flex-1 rounded-xl border border-border py-2.5 text-sm font-semibold text-text-primary disabled:opacity-50"
            >
              Cancel
            </button>

            <LoadingButton
              type="submit"
              isLoading={saving}
              loadingText="Creating..."
              disabled={
                teacherLoading ||
                teachers.length === 0 ||
                selectedTeacherId === null
              }
              className="ui-btn-primary flex-1 rounded-xl py-2.5 text-sm font-semibold disabled:opacity-50"
            >
              Create Course Batch
            </LoadingButton>
          </div>
        </form>
      </ModalPanel>
    </ModalOverlay>
  );
}
