"use client";

import { useEffect, type ReactNode } from "react";
import Lenis from "lenis";
import { setLenisInstance } from "@/lib/scroll/lenis-instance";

/**
 * Single global Lenis smooth-scroll controller.
 * - Uses native touch scrolling on mobile (`syncTouch: false`).
 * - Disabled automatically when `prefers-reduced-motion: reduce` is active.
 * - Properly pauses/resumes via `useScrollLock` when modals are open.
 * - Cleans up its RAF loop and instance on unmount.
 */
export function SmoothScrollProvider({ children }: { children: ReactNode }) {
  useEffect(() => {
    if (typeof window === "undefined") return;

    const reducedMotionQuery = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    );
    if (reducedMotionQuery.matches) {
      return;
    }

    const lenis = new Lenis({
      duration: 1.05,
      easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      syncTouch: false,
      wheelMultiplier: 0.95,
      prevent: (node: Element) =>
        Boolean(node.closest("[data-lenis-prevent], [role='dialog']")),
    });

    setLenisInstance(lenis);

    let rafId = 0;
    function onFrame(time: number) {
      lenis.raf(time);
      rafId = window.requestAnimationFrame(onFrame);
    }

    rafId = window.requestAnimationFrame(onFrame);

    return () => {
      window.cancelAnimationFrame(rafId);
      setLenisInstance(null);
      lenis.destroy();
    };
  }, []);

  return <>{children}</>;
}
