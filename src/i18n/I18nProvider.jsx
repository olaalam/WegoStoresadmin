import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { translate } from "./translations";

const LANGUAGE_STORAGE_KEY = "wego-language";
const LanguageContext = createContext(null);

function getInitialLanguage() {
  const savedLanguage = localStorage.getItem(LANGUAGE_STORAGE_KEY);
  return savedLanguage === "ar" || savedLanguage === "en" ? savedLanguage : "en";
}

export function I18nProvider({ children }) {
  const [language, setLanguageState] = useState(getInitialLanguage);
  const isRTL = language === "ar";

  const setLanguage = useCallback((nextLanguage) => {
    if (nextLanguage !== "ar" && nextLanguage !== "en") return;
    localStorage.setItem(LANGUAGE_STORAGE_KEY, nextLanguage);
    setLanguageState(nextLanguage);
  }, []);

  const t = useCallback(
    (key, values) => translate(language, key, values),
    [language]
  );

  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = isRTL ? "rtl" : "ltr";
  }, [language, isRTL]);

  const contextValue = useMemo(
    () => ({ language, setLanguage, isRTL, t }),
    [language, setLanguage, isRTL, t]
  );

  return (
    <LanguageContext.Provider value={contextValue}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useI18n() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error("useI18n must be used within an I18nProvider.");
  }
  return context;
}
