"use client";

import { useRef } from "react";
import { useScrollLock } from "@/hooks/useScrollLock";
import { ModalOverlay, ModalPanel } from "@/components/ui/ModalShell";
import StudentQRCode from "@/components/teacher/attendance/StudentQRCode";

interface StudentQRModalProps {
  qrToken: string;
  studentName: string;
  onClose: () => void;
}

export default function StudentQRModal({
  qrToken,
  studentName,
  onClose,
}: StudentQRModalProps) {
  const qrRef = useRef<HTMLDivElement>(null);
  useScrollLock(true);

  function downloadQR() {
    const svg = qrRef.current?.querySelector("svg");
    if (!svg) return;

    const svgData = new XMLSerializer().serializeToString(svg);
    const blob = new Blob([svgData], {
      type: "image/svg+xml;charset=utf-8",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = `${studentName.replace(/[^a-z0-9]/gi, "_")}_QR.svg`;
    link.click();

    URL.revokeObjectURL(url);
  }

  function printQR() {
    const svg = qrRef.current?.querySelector("svg");
    if (!svg) return;

    const printWindow = window.open("", "_blank");
    if (!printWindow) return;

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Student QR Code</title>
          <style>
            body {
              font-family: Arial, sans-serif;
              display: flex;
              flex-direction: column;
              align-items: center;
              justify-content: center;
              min-height: 100vh;
            }
            svg {
              width: 250px;
              height: 250px;
            }
            h3 { margin-top: 20px; }
          </style>
        </head>
        <body>
          ${svg.outerHTML}
          <h3>${studentName.replace(/[<>&"']/g, "")}</h3>
          <p>Student Attendance QR</p>
          <script>
            window.onload = () => {
              window.print();
              window.onafterprint = () => window.close();
            };
          </script>
        </body>
      </html>
    `);

    printWindow.document.close();
  }

  return (
    <ModalOverlay
      className="fixed inset-0 z-[130] flex items-center justify-center p-4"
      backdropClassName="bg-black/60 backdrop-blur-sm"
      onBackdropClick={onClose}
    >
      <ModalPanel className="ui-elevated w-full max-w-sm rounded-3xl p-6">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold">Student QR Code</h2>
          <button
            type="button"
            onClick={onClose}
            className="text-xl text-text-muted"
            aria-label="Close"
          >
            ×
          </button>
        </div>

        <div ref={qrRef} className="mt-5">
          <StudentQRCode qrToken={qrToken} studentName={studentName} />
        </div>

        {qrToken && (
          <div className="mt-5 grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={downloadQR}
              className="rounded-xl bg-primary py-3 text-sm font-semibold text-white"
            >
              Download QR
            </button>

            <button
              type="button"
              onClick={printQR}
              className="rounded-xl border border-border py-3 text-sm font-semibold"
            >
              Print QR
            </button>
          </div>
        )}
      </ModalPanel>
    </ModalOverlay>
  );
}
