export type AppLanguageCode =
  | 'en'
  | 'hi'
  | 'hi-Latn'
  | 'ta'
  | 'bn'
  | 'mr'
  | 'te'
  | 'gu'
  | 'kn'
  | 'or'
  | 'ml';

export type CeovaAppKey = 'admin' | 'staff' | 'kitchen' | 'order';

export interface LanguageOption {
  code: AppLanguageCode;
  name: string;
  nativeName: string;
  note?: string;
  isDefault?: boolean;
}

export const SUPPORTED_LANGUAGES: LanguageOption[] = [
  { code: 'en', name: 'English', nativeName: 'English', isDefault: true },
  { code: 'hi', name: 'Hindi', nativeName: 'हिन्दी' },
  { code: 'hi-Latn', name: 'Hinglish', nativeName: 'Hinglish', note: 'Hindi in English letters' },
  { code: 'ta', name: 'Tamil', nativeName: 'தமிழ்' },
  { code: 'bn', name: 'Bengali', nativeName: 'বাংলা' },
  { code: 'mr', name: 'Marathi', nativeName: 'मराठी' },
  { code: 'te', name: 'Telugu', nativeName: 'తెలుగు' },
  { code: 'gu', name: 'Gujarati', nativeName: 'ગુજરાતી' },
  { code: 'kn', name: 'Kannada', nativeName: 'ಕನ್ನಡ' },
  { code: 'or', name: 'Odia', nativeName: 'ଓଡ଼ିଆ' },
  { code: 'ml', name: 'Malayalam', nativeName: 'മലയാളം' },
];

export interface AppLanguageConfig {
  admin: AppLanguageCode;
  staff: AppLanguageCode;
  kitchen: AppLanguageCode;
  order: AppLanguageCode;
}

export const DEFAULT_APP_LANGUAGES: AppLanguageConfig = {
  admin: 'en',
  staff: 'en',
  kitchen: 'en',
  order: 'en',
};

export interface AppTargetMeta {
  key: CeovaAppKey;
  label: string;
  shortLabel: string;
  description: string;
}

export const CEOVA_APP_TARGETS: AppTargetMeta[] = [
  {
    key: 'admin',
    label: 'Admin Dashboard',
    shortLabel: 'Admin',
    description: 'Controls labels across this management portal immediately.',
  },
  {
    key: 'staff',
    label: 'Staff App',
    shortLabel: 'Staff',
    description: 'Waiter order-taking, table status, and attendance interface.',
  },
  {
    key: 'kitchen',
    label: 'Kitchen App (KDS)',
    shortLabel: 'Kitchen',
    description: 'Live KOT queue, prep timers, and ready/served actions.',
  },
  {
    key: 'order',
    label: 'Order App (Customer)',
    shortLabel: 'Order',
    description: 'QR table menu, cart, checkout, and My Bill customer view.',
  },
];

export function getLanguageMeta(code: AppLanguageCode | string | undefined): LanguageOption {
  return SUPPORTED_LANGUAGES.find((l) => l.code === code) || SUPPORTED_LANGUAGES[0];
}

export function isValidLanguageCode(code: unknown): code is AppLanguageCode {
  return typeof code === 'string' && SUPPORTED_LANGUAGES.some((l) => l.code === code);
}
