import { useTranslations } from 'next-intl';

export function Footer() {
  const t = useTranslations('common');
  return (
    <footer className="border-t bg-secondary/40">
      <div className="container flex flex-col items-center justify-between gap-2 py-6 text-sm text-muted-foreground sm:flex-row">
        <p>
          {t('appName')} — {t('tagline')}
        </p>
        <p className="text-xs">© {new Date().getFullYear()} CITAC</p>
      </div>
    </footer>
  );
}
