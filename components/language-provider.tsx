"use client";

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { translate, type Translate } from "@/lib/i18n";
import { DEFAULT_LANGUAGE, LANGUAGE_COOKIE, type Language } from "@/lib/locale";

interface LanguageContextValue {
  language: Language;
  setLanguage: (language: Language) => void;
  t: Translate;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({ initialLanguage, children }: { initialLanguage: Language; children: ReactNode }) {
  const [language, setLanguage] = useState(initialLanguage);
  const value = useMemo<LanguageContextValue>(() => ({
    language,
    t: (source, values) => translate(language, source, values),
    setLanguage: next => {
      setLanguage(next);
      const secure = window.location.protocol === "https:" ? "; Secure" : "";
      document.cookie = `${LANGUAGE_COOKIE}=${next}; Path=/; Max-Age=31536000; SameSite=Lax${secure}`;
    },
  }), [language]);

  useEffect(() => {
    document.documentElement.lang = language;
    document.title = translate(language, "비 더 레전드");
  }, [language]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

const fallbackLanguage: LanguageContextValue = {
  language: DEFAULT_LANGUAGE,
  t: (source, values) => translate(DEFAULT_LANGUAGE, source, values),
  setLanguage: () => {},
};

export function useLanguage() {
  return useContext(LanguageContext) ?? fallbackLanguage;
}
