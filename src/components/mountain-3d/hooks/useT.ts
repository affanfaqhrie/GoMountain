// Jembatan tipe ke konteks i18n proyek (src/i18n/I18nContext.jsx adalah JS tanpa anotasi,
// sehingga TypeScript menginferensi useI18n sebagai never). Runtime sama persis.
import { useI18n } from '../../../i18n/I18nContext.jsx';

export interface I18nApi {
  t(key: string, params?: Record<string, string | number>): string;
  lang: string;
  setLang(lang: string): void;
  languages: readonly { code: string; flag: string; label: string }[];
}

export function useT(): I18nApi {
  return useI18n() as unknown as I18nApi;
}
