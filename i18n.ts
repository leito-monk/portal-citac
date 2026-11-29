import { getRequestConfig } from 'next-intl/server';
import { cookies } from 'next/headers';

export const locales = ['es', 'zh-CN'] as const;
export type AppLocale = (typeof locales)[number];

/**
 * El locale se resuelve por cookie `citac_locale` (es | zh-CN).
 * Si no existe, `middleware.ts` lo fija a partir de `Accept-Language`.
 */
export default getRequestConfig(async () => {
  let locale: AppLocale = 'es';
  try {
    const cookieStore = cookies();
    const value = cookieStore.get('citac_locale')?.value;
    if (value === 'zh-CN' || value === 'es') locale = value;
  } catch {
    // fuera de request (build) → default es
  }

  return {
    locale,
    messages: (await import(`./messages/${locale}.json`)).default
  };
});
