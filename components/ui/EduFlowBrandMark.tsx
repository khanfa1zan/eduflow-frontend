"use client";

import { GraduationCap } from "lucide-react";

interface EduFlowBrandMarkProps {
  size?: "sm" | "md" | "lg";
  className?: string;
}

const SIZE_CLASSES = {
  sm: "h-8 w-8 rounded-lg",
  md: "h-9 w-9 rounded-lg",
  lg: "h-11 w-11 rounded-xl",
};

const ICON_SIZES = {
  sm: 17,
  md: 18,
  lg: 22,
};

export default function EduFlowBrandMark({
  size = "md",
  className = "",
}: EduFlowBrandMarkProps) {
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center bg-primary text-white shadow-xs ${SIZE_CLASSES[size]} ${className}`}
      aria-hidden="true"
    >
      <GraduationCap size={ICON_SIZES[size]} strokeWidth={2} />
    </span>
  );
}
