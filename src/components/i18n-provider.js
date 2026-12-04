'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { translate } from '@/lib/i18n';
import { setAppLanguageAction } from '@/app/workspace-actions';

const STORAGE_KEY = 'songstage-lang';

const I18nContext = createContext({
  language: 'es',
  setLanguage: () => {},
  t: (key, fallback) => translate('es', key, fallback),
});

export function I18nProvider({ initialLanguage = 'es', children }) {
  const [language, setLangState] = useState(initialLanguage || 'es');

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved && ['es', 'en', 'pt'].includes(saved) && saved !== language) {
        setLangState(saved);
      }
    } catch {
      // ignore storage access issues
    }
  }, []);

  const setLanguage = useCallback((nextLang, { persistServer = true } = {}) => {
    const clean = ['es', 'en', 'pt'].includes(nextLang) ? nextLang : 'es';
    setLangState(clean);
    try {
      window.localStorage.setItem(STORAGE_KEY, clean);
      document.documentElement.lang = clean;
    } catch {
      // ignore
    }
    if (persistServer) {
      setAppLanguageAction(clean).catch(() => {});
    }
  }, []);

  const t = useCallback((key, fallback = '') => translate(language, key, fallback), [language]);

  const value = useMemo(() => ({ language, setLanguage, t }), [language, setLanguage, t]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  return useContext(I18nContext);
}
