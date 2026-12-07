import type { Locale } from "@/i18n/config";

/** A short text in both site languages. */
export interface Bilingual {
  en: string;
  de: string;
}

export const pick = (text: Bilingual, locale: Locale): string => text[locale];
