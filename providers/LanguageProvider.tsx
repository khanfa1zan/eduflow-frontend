"use client";

import { createContext, useContext, useEffect, type ReactNode } from "react";
import {
  translations,
  DEFAULT_LANGUAGE,
  type Language,
  type Translations,
} from "@/lib/i18n/translations";

interface LanguageContextType {
  language: Language;
  t: Translations;
  isRtl: false;
  direction: "ltr";
}

const LanguageContext = createContext<LanguageContextType | undefined>(
  undefined,
);

const CONTEXT_VALUE: LanguageContextType = {
  language: DEFAULT_LANGUAGE,
  t: translations.en,
  isRtl: false,
  direction: "ltr",
};

export function LanguageProvider({ children }: { children: ReactNode }) {
  useEffect(() => {
    const html = document.documentElement;
    html.lang = "en";
    html.dir = "ltr";
  }, []);

  return (
    <LanguageContext.Provider value={CONTEXT_VALUE}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error("useLanguage must be used within LanguageProvider");
  }
  return context;
}
