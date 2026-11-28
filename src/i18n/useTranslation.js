import { createContext, createElement, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { en } from './en';
import { hi } from './hi';

export const SUPPORTED_LANGUAGES = ['en', 'hi'];
const STORAGE_KEY = 'spt_language';

const DICTIONARIES = { en, hi };

function getNestedValue(obj, path) {
  if (!obj || !path) return undefined;
  return path.split('.').reduce((acc, key) => (acc && acc[key] !== undefined ? acc[key] : undefined), obj);
}

function interpolate(template, params) {
  if (typeof template !== 'string' || !params) return template;
  return template.replace(/\{(\w+)\}/g, (_, token) =>
    params[token] !== undefined ? String(params[token]) : `{${token}}`
  );
}

function readInitialLanguage() {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved && SUPPORTED_LANGUAGES.includes(saved)) {
      return saved;
    }
  } catch {
    // Ignore storage read restrictions in private modes
  }
  return 'en';
}

const LanguageContext = createContext({
  language: 'en',
  setLanguage: () => {},
  toggleLanguage: () => {},
  t: (key) => key,
});

export function LanguageProvider({ children }) {
  const [language, setLanguageState] = useState(readInitialLanguage);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, language);
    } catch {
      // Ignore storage write errors
    }
    if (typeof document !== 'undefined') {
      document.documentElement.lang = language === 'hi' ? 'hi' : 'en';
    }
  }, [language]);

  const setLanguage = useCallback((nextLang) => {
    if (SUPPORTED_LANGUAGES.includes(nextLang)) {
      setLanguageState(nextLang);
    }
  }, []);

  const toggleLanguage = useCallback(() => {
    setLanguageState((prev) => (prev === 'en' ? 'hi' : 'en'));
  }, []);

  const t = useCallback(
    (key, params) => {
      const activeDict = DICTIONARIES[language] || DICTIONARIES.en;
      const value = getNestedValue(activeDict, key) ?? getNestedValue(DICTIONARIES.en, key) ?? key;
      return interpolate(value, params);
    },
    [language]
  );

  const contextValue = useMemo(
    () => ({
      language,
      setLanguage,
      toggleLanguage,
      t,
    }),
    [language, setLanguage, toggleLanguage, t]
  );

  return createElement(LanguageContext.Provider, { value: contextValue }, children);
}

export function useTranslation() {
  return useContext(LanguageContext);
}
