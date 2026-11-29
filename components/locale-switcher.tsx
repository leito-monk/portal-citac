'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useTransition } from 'react';
import { Languages } from 'lucide-react';
import { Button } from '@/components/ui/button';

/**
 * Cambia el locale escribiendo la cookie `citac_locale` y recargando.
 * (El locale se resuelve por cookie, no por prefijo de URL.)
 */
export function LocaleSwitcher() {
  const locale = useLocale();
  const t = useTranslations('common');
  const [pending, startTransition] = useTransition();

  function switchTo(next: 'es' | 'zh-CN') {
    if (next === locale) return;
    document.cookie = `citac_locale=${next}; path=/; max-age=31536000; samesite=lax`;
    // El cliente REST (api-client.ts) lee el locale de localStorage para
    // localizar los mensajes de error sin recargar.
    window.localStorage.setItem('citac_locale', next);
    window.location.reload();
  }

  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={() => switchTo(locale === 'es' ? 'zh-CN' : 'es')}
      disabled={pending}
      aria-label={t('language')}
      className="gap-1.5"
    >
      <Languages className="h-4 w-4" aria-hidden />
      {locale === 'es' ? t('chinese') : t('spanish')}
    </Button>
  );
}
