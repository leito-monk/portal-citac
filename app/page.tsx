import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { Building2, CalendarDays, Globe2, MessagesSquare } from 'lucide-react';
import { Header } from '@/components/header';
import { Footer } from '@/components/footer';
import { Button } from '@/components/ui/button';

export default function LandingPage() {
  const t = useTranslations('landing');
  const tCommon = useTranslations('common');

  const features = [
    { icon: CalendarDays, title: t('feature1Title'), text: t('feature1Text') },
    { icon: Building2, title: t('feature2Title'), text: t('feature2Text') },
    { icon: MessagesSquare, title: t('feature3Title'), text: t('feature3Text') },
    { icon: Globe2, title: t('feature4Title'), text: t('feature4Text') }
  ];

  const steps = [
    { title: t('how1Title'), text: t('how1Text') },
    { title: t('how2Title'), text: t('how2Text') },
    { title: t('how3Title'), text: t('how3Text') }
  ];

  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main id="main" className="flex-1">
        {/* Hero */}
        <section className="bg-citac-blue text-white">
          <div className="container flex flex-col items-start gap-6 py-20 sm:py-28">
            <h1 className="max-w-3xl text-3xl font-bold leading-tight sm:text-5xl text-balance">
              {t('heroTitle')}
            </h1>
            <p className="max-w-2xl text-base text-white/80 sm:text-lg">{t('heroSubtitle')}</p>
            <div className="flex flex-wrap gap-3">
              <Button asChild size="lg" variant="accent">
                <Link href="/login">{t('ctaStart')}</Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="border-white/40 bg-transparent text-white hover:bg-white/10 hover:text-white"
              >
                <Link href="/login">{t('ctaLogin')}</Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="ghost"
                className="text-white hover:bg-white/10 hover:text-white"
              >
                <Link href="/empresas">{t('ctaCompanies')}</Link>
              </Button>
            </div>
          </div>
        </section>

        {/* Features */}
        <section className="container py-16">
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {features.map((f) => (
              <div key={f.title} className="rounded-lg border bg-card p-5 shadow-sm">
                <f.icon className="mb-3 h-8 w-8 text-citac-red" aria-hidden />
                <h2 className="mb-1 font-semibold">{f.title}</h2>
                <p className="text-sm text-muted-foreground">{f.text}</p>
              </div>
            ))}
          </div>
        </section>

        {/* How it works */}
        <section className="bg-secondary/40 py-16">
          <div className="container">
            <h2 className="mb-8 text-2xl font-bold">{t('howTitle')}</h2>
            <ol className="grid gap-6 sm:grid-cols-3">
              {steps.map((s, i) => (
                <li key={s.title} className="rounded-lg border bg-card p-5 shadow-sm">
                  <span
                    aria-hidden
                    className="mb-3 flex h-8 w-8 items-center justify-center rounded-full bg-citac-blue text-sm font-bold text-white"
                  >
                    {i + 1}
                  </span>
                  <h3 className="mb-1 font-semibold">{s.title}</h3>
                  <p className="text-sm text-muted-foreground">{s.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="container py-16 text-center">
          <p className="mb-4 text-muted-foreground">{tCommon('tagline')}</p>
          <Button asChild size="lg">
            <Link href="/login">{t('ctaStart')}</Link>
          </Button>
        </section>
      </main>
      <Footer />
    </div>
  );
}
