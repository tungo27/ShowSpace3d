import React, { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';

export type AppLanguage = 'vi' | 'en';

interface LanguageContextValue {
  language: AppLanguage;
  isEnglish: boolean;
  setLanguage: (language: AppLanguage) => void;
  toggleLanguage: () => void;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

/** Hỗ trợ song ngữ Tiếng Việt & Tiếng Anh cho tiếp tân ảo và trải nghiệm showroom. */
export const LanguageProvider = ({ children }: { children: ReactNode }) => {
  const [language, setLanguage] = useState<AppLanguage>('vi');

  const toggleLanguage = useCallback(() => {
    setLanguage((prev) => (prev === 'vi' ? 'en' : 'vi'));
  }, []);

  const value = useMemo<LanguageContextValue>(
    () => ({
      language,
      isEnglish: language === 'en',
      setLanguage,
      toggleLanguage,
    }),
    [language, toggleLanguage]
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
};

export const useLanguage = (): LanguageContextValue => {
  const context = useContext(LanguageContext);
  if (!context) throw new Error('useLanguage phải dùng trong LanguageProvider');
  return context;
};
