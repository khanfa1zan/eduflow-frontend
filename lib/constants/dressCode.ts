export const DRESS_CODE_OPTIONS = [
  { value: "ID_CARD", label: "ID Card" },
  { value: "INSTITUTE_SHIRT", label: "Institute Shirt" },
  { value: "FORMAL_PANT", label: "Formal Pant" },
  { value: "TIE", label: "Tie" },
] as const;

export type DressCodeOption = (typeof DRESS_CODE_OPTIONS)[number]["value"];

const DRESS_CODE_LABEL_MAP: Record<string, string> = {
  ID_CARD: "ID Card",
  INSTITUTE_SHIRT: "Institute Shirt",
  FORMAL_PANT: "Formal Pant",
  TIE: "Tie",
};

/**
 * Formats a dress-code issue enum value for display.
 * Falls back to title-cased text so any historical database values render safely.
 */
export function formatDressCodeIssue(value: string): string {
  const normalized = value.trim().toUpperCase();
  if (normalized in DRESS_CODE_LABEL_MAP) {
    return DRESS_CODE_LABEL_MAP[normalized];
  }

  return value
    .trim()
    .toLowerCase()
    .split("_")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}
