import type { Lang } from '@/data/types';

/** App languages with full UI copy. */
export type LangInfo = { code: Lang; nameNative: string; nameEn: string; locale: string };

export const LANGUAGES: LangInfo[] = [
  { code: 'en', nameNative: 'English', nameEn: 'English', locale: 'en-IN' },
  { code: 'hi', nameNative: 'हिंदी', nameEn: 'Hindi', locale: 'hi-IN' },
];

const CODES = new Set(LANGUAGES.map((l) => l.code));

export function isLang(v: unknown): v is Lang {
  return typeof v === 'string' && CODES.has(v as Lang);
}

export function langInfo(code: Lang): LangInfo {
  return LANGUAGES.find((l) => l.code === code) ?? LANGUAGES[0];
}

export function localeFor(code: Lang): string {
  return langInfo(code).locale;
}
