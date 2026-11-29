import type { Metadata } from 'next';
import { NextIntlClientProvider } from 'next-intl';
import { getMessages, getTranslations, unstable_setRequestLocale } from 'next-intl/server';
import { cookies } from 'next/headers';
import './globals.css';

export const metadata: Metadata = {
  title: {
    default: 'Portal CITAC — Cluster de Innovación Tecnológica Argentina–China',
    template: '%s · Portal CITAC'
  },
  description:
    'Portal B2B de CITAC para preparar, gestionar y dar seguimiento a los contactos entre empresas argentinas y chinas.'
};

export default async function RootLayout({
  children
}: {
  children: React.ReactNode;
}) {
  const cookieStore = cookies();
  const locale =
    cookieStore.get('citac_locale')?.value === 'zh-CN' ? 'zh-CN' : 'es';
  unstable_setRequestLocale(locale);
  const messages = await getMessages();
  const t = await getTranslations({ locale, namespace: 'common' });

  return (
    <html lang={locale} suppressHydrationWarning>
      <body className="min-h-screen antialiased">
        <NextIntlClientProvider
          locale={locale}
          messages={messages}
          timeZone="America/Argentina/Buenos_Aires"
        >
          <a
            href="#main"
            className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-primary focus:px-3 focus:py-2 focus:text-primary-foreground"
          >
            {t('appName')}
          </a>
          {children}
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
