import React, { createContext, useContext, useEffect, useState } from 'react';

export type AppLang = 'en' | 'hi';

const LANG_KEY = 'mp_lang';

interface LanguageContextValue {
  lang: AppLang;
  setLang: (lang: AppLang) => void;
  toggleLang: () => void;
  t: (enText: string, hiText: string) => string;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<AppLang>(() => {
    if (typeof window === 'undefined') return 'en';
    const saved = window.localStorage.getItem(LANG_KEY);
    return saved === 'hi' ? 'hi' : 'en';
  });

  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(LANG_KEY, lang);
      document.documentElement.lang = lang;
    }
  }, [lang]);

  function setLang(next: AppLang) {
    setLangState(next);
  }

  function toggleLang() {
    setLangState((prev) => (prev === 'en' ? 'hi' : 'en'));
  }

  function t(enText: string, hiText: string): string {
    return lang === 'hi' ? hiText : enText;
  }

  return (
    <LanguageContext.Provider value={{ lang, setLang, toggleLang, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useLanguage must be used within LanguageProvider');
  }
  return ctx;
}
