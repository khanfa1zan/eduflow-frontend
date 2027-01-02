"use client";

import { useEffect } from "react";
import { pauseLenis, resumeLenis } from "@/lib/scroll/lenis-instance";

let savedScrollY = 0;
let savedHtmlOverflow = "";
let savedBodyOverflow = "";
let savedBodyPaddingRight = "";

/**
 * Global reference-counted scroll lock hook for modals & dialogs.
 * - Prevents background scrolling (and pauses Lenis smooth scrolling).
 * - Compensates for scrollbar width to prevent layout shifts.
 * - Preserves scroll position and handles nested/overlapping modals safely.
 */
export function useScrollLock(isLocked: boolean): void {
  useEffect(() => {
    if (!isLocked || typeof window === "undefined") return;

    const html = document.documentElement;
    const body = document.body;

    const currentCount = parseInt(html.dataset.scrollLockCount || "0", 10);
    const nextCount = currentCount + 1;
    html.dataset.scrollLockCount = String(nextCount);

    if (nextCount === 1) {
      savedScrollY = window.scrollY;
      savedHtmlOverflow = html.style.overflow;
      savedBodyOverflow = body.style.overflow;
      savedBodyPaddingRight = body.style.paddingRight;

      const scrollbarWidth = window.innerWidth - html.clientWidth;
      if (scrollbarWidth > 0) {
        body.style.paddingRight = `${scrollbarWidth}px`;
      }

      html.style.overflow = "hidden";
      body.style.overflow = "hidden";
      pauseLenis();
    }

    return () => {
      const countNow = parseInt(html.dataset.scrollLockCount || "1", 10);
      const updatedCount = Math.max(0, countNow - 1);
      html.dataset.scrollLockCount = String(updatedCount);

      if (updatedCount === 0) {
        html.style.overflow = savedHtmlOverflow;
        body.style.overflow = savedBodyOverflow;
        body.style.paddingRight = savedBodyPaddingRight;
        resumeLenis();

        if (window.scrollY !== savedScrollY) {
          window.scrollTo({ top: savedScrollY, behavior: "auto" });
        }
      }
    };
  }, [isLocked]);
}
