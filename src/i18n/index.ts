import { useLang, tx } from '@/data/store';
import type { LText } from '@/data/types';
import { localeFor } from './languages';
import { en, hi, type Key } from './strings';

export type { Key };
export { LANGUAGES, isLang, langInfo, localeFor } from './languages';

export function useT() {
  const { lang } = useLang();
  const dict = lang === 'hi' ? hi : en;
  const t = (key: Key, vars?: Record<string, string | number>) => {
    let s: string = dict[key] ?? en[key] ?? key;
    if (vars) for (const [k, v] of Object.entries(vars)) s = s.split(`{${k}}`).join(String(v));
    return s;
  };
  const L = (v: LText | undefined) => tx(v, lang);
  const locale = localeFor(lang);
  const money = (n: number) => '₹' + n.toLocaleString('en-IN');
  const dateLabel = (key: string) => {
    const d = new Date(key + 'T12:00:00');
    const today = new Date();
    today.setHours(12, 0, 0, 0);
    const diff = Math.round((d.getTime() - today.getTime()) / 86400000);
    if (diff === 0) return t('today');
    if (diff === 1) return t('tomorrow');
    return d.toLocaleDateString(locale, { weekday: 'short', day: 'numeric', month: 'short' });
  };
  const ago = (at: number) => {
    const m = Math.round((Date.now() - at) / 60000);
    if (m < 1) return t('justNow');
    if (lang === 'hi') {
      if (m < 60) return `${Math.max(m, 1)} मिनट पहले`;
      if (m < 1440) return `${Math.round(m / 60)} घंटे पहले`;
      return `${Math.round(m / 1440)} दिन पहले`;
    }
    if (m < 60) return `${Math.max(m, 1)} min ago`;
    if (m < 1440) return `${Math.round(m / 60)} h ago`;
    return `${Math.round(m / 1440)} d ago`;
  };
  return { t, L, lang, locale, money, dateLabel, ago };
}
