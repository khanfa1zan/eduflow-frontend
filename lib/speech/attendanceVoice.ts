"use client";

export type AttendanceVoiceType = "TEACHER" | "STUDENT";

const ATTENDANCE_VOICE_TEXT: Record<AttendanceVoiceType, string> = {
  TEACHER: "Instructor attendance has been recorded.",
  STUDENT: "Student attendance has been recorded successfully.",
};

let lastPlayedKey = "";
let lastPlayedAt = 0;

function pickPreferredEnglishVoice(
  synth: SpeechSynthesis,
): SpeechSynthesisVoice | null {
  const voices = synth.getVoices();
  if (!voices || voices.length === 0) return null;

  const englishVoices = voices.filter((voice) =>
    voice.lang.toLowerCase().startsWith("en"),
  );
  if (englishVoices.length > 0) {
    return (
      englishVoices.find((voice) =>
        /google|microsoft|natural|neural|samantha|aria|david|zira/i.test(
          voice.name,
        ),
      ) ?? englishVoices[0]
    );
  }

  return null;
}

/**
 * Plays non-blocking English speech confirmation after successful
 * attendance submission. Safe if SpeechSynthesis is unavailable or blocked.
 */
export function speakAttendanceConfirmation(type: AttendanceVoiceType): void {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    return;
  }

  const now = Date.now();
  const dedupeKey = type;
  if (lastPlayedKey === dedupeKey && now - lastPlayedAt < 1200) {
    return;
  }
  lastPlayedKey = dedupeKey;
  lastPlayedAt = now;

  try {
    const synth = window.speechSynthesis;
    const utterance = new SpeechSynthesisUtterance(ATTENDANCE_VOICE_TEXT[type]);
    utterance.lang = "en-US";
    utterance.rate = 0.98;
    utterance.pitch = 1.0;

    const preferredVoice = pickPreferredEnglishVoice(synth);
    if (preferredVoice) {
      utterance.voice = preferredVoice;
    }

    synth.cancel();
    synth.speak(utterance);
  } catch {
    // Ignore blocked or unsupported browser SpeechSynthesis errors.
  }
}
