'use client';

import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { DICTIONARIES } from './dictionaries';
import { AppLanguageCode } from './languages';

const resources = Object.fromEntries(
  (Object.keys(DICTIONARIES) as AppLanguageCode[]).map((code) => [
    code,
    { translation: DICTIONARIES[code] },
  ])
);

if (!i18n.isInitialized) {
  void i18n.use(initReactI18next).init({
    resources,
    lng: 'en',
    fallbackLng: 'en',
    interpolation: { escapeValue: false },
    keySeparator: false,
    nsSeparator: false,
    react: { useSuspense: false },
  });
}

export default i18n;
