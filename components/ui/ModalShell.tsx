"use client";

import type { MouseEvent, ReactNode } from "react";
import { motion } from "framer-motion";
import { useScrollLock } from "@/hooks/useScrollLock";
import {
  modalBackdropVariants,
  modalPanelVariants,
} from "@/lib/motion/variants";

interface ModalOverlayProps {
  children: ReactNode;
  className?: string;
  backdropClassName?: string;
  onBackdropClick?: () => void;
  ariaLabel?: string;
}

/**
 * Shared animated overlay for all EduFlow modals and dialogs.
 * Place inside Framer Motion's <AnimatePresence> so backdrop and panel
 * finish their exit animations before unmounting.
 */
export function ModalOverlay({
  children,
  className = "fixed inset-0 z-50 flex items-center justify-center p-4",
  backdropClassName = "bg-slate-950/35 backdrop-blur-sm",
  onBackdropClick,
  ariaLabel,
}: ModalOverlayProps) {
  useScrollLock(true);

  return (
    <motion.div
      initial="hidden"
      animate="visible"
      exit="exit"
      data-lenis-prevent
      aria-label={ariaLabel}
      className={className}
    >
      <motion.div
        aria-hidden="true"
        variants={modalBackdropVariants}
        onClick={onBackdropClick}
        className={`fixed inset-0 ${backdropClassName}`}
      />
      {children}
    </motion.div>
  );
}

interface ModalPanelProps {
  children: ReactNode;
  className?: string;
  ariaLabel?: string;
  role?: "dialog" | "alertdialog";
  onClick?: (event: MouseEvent<HTMLDivElement>) => void;
}

/**
 * Shared animated panel for all EduFlow modals and dialogs.
 * Must be rendered inside <ModalOverlay> (or a variant-propagating motion parent).
 */
export function ModalPanel({
  children,
  className = "",
  ariaLabel,
  role = "dialog",
  onClick,
}: ModalPanelProps) {
  return (
    <motion.div
      role={role}
      aria-modal="true"
      aria-label={ariaLabel}
      variants={modalPanelVariants}
      onClick={onClick}
      className={`relative z-10 ${className}`}
    >
      {children}
    </motion.div>
  );
}
