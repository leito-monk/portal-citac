import type { ReactNode } from 'react';
import { ExternalLink } from 'lucide-react';
import { getLocale, getTranslations } from 'next-intl/server';
import { prisma } from '@/lib/prisma';
import { resolveContent } from '@/lib/i18n';
import { Header } from '@/components/header';
import { Footer } from '@/components/footer';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

export const dynamic = 'force-dynamic';

interface PublicCompany {
  id: string;
  name: string;
  nameZh: string | null;
  sector: string | null;
  description: string | null;
  descriptionZh: string | null;
  website: string | null;
}

function CompanyCard({
  company,
  locale,
  websiteLabel,
  footer
}: {
  company: PublicCompany;
  locale: string;
  websiteLabel: string;
  footer: ReactNode;
}) {
  const content = company as unknown as Record<string, unknown>;
  const name = resolveContent(content, locale, 'name') || company.name;
  const description = resolveContent(content, locale, 'description');

  return (
    <Card>
      <CardContent className="space-y-2 p-5">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <h3 className="font-semibold">{name}</h3>
          {company.sector ? <Badge variant="outline">{company.sector}</Badge> : null}
        </div>
        {description ? <p className="text-sm text-muted-foreground">{description}</p> : null}
        {company.website ? (
          <a
            href={company.website}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-sm text-citac-blue underline underline-offset-2"
          >
            {websiteLabel}
            <ExternalLink className="h-3.5 w-3.5" aria-hidden />
          </a>
        ) : null}
        {footer}
      </CardContent>
    </Card>
  );
}

export default async function PublicCompaniesPage() {
  const t = await getTranslations('publicCompanies');
  const locale = await getLocale();

  const [argentine, chinese] = await Promise.all([
    prisma.company.findMany({
      where: {
        country: 'AR',
        missions: {
          some: { mission: { status: { in: ['published', 'completed'] } } }
        }
      },
      select: {
        id: true,
        name: true,
        nameZh: true,
        sector: true,
        description: true,
        descriptionZh: true,
        website: true,
        missions: {
          where: { mission: { status: { in: ['published', 'completed'] } } },
          select: { mission: { select: { name: true, nameZh: true } } }
        }
      },
      orderBy: { name: 'asc' }
    }),
    prisma.company.findMany({
      where: {
        country: 'CN',
        interactions: { some: {} }
      },
      select: {
        id: true,
        name: true,
        nameZh: true,
        sector: true,
        description: true,
        descriptionZh: true,
        website: true,
        _count: { select: { interactions: true } }
      },
      orderBy: { name: 'asc' }
    })
  ]);

  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main id="main" className="container flex-1 py-12">
        <div className="mb-10">
          <h1 className="text-3xl font-bold">{t('title')}</h1>
          <p className="mt-2 max-w-2xl text-muted-foreground">{t('subtitle')}</p>
        </div>

        <div className="grid gap-10 lg:grid-cols-2">
          <section aria-labelledby="argentine-companies" className="space-y-4">
            <div>
              <h2 id="argentine-companies" className="text-xl font-semibold">
                {t('arTitle')}
              </h2>
              <p className="text-sm text-muted-foreground">{t('arHint')}</p>
            </div>
            {argentine.length === 0 ? (
              <p className="rounded-lg border border-dashed p-6 text-sm text-muted-foreground">
                {t('arEmpty')}
              </p>
            ) : (
              <div className="space-y-3">
                {argentine.map((company) => (
                  <CompanyCard
                    key={company.id}
                    company={company}
                    locale={locale}
                    websiteLabel={t('website')}
                    footer={
                      <div className="flex flex-wrap items-center gap-1 pt-1">
                        <span className="text-xs text-muted-foreground">{t('mission')}:</span>
                        {company.missions.map(({ mission }) => (
                          <Badge key={mission.name} variant="secondary">
                            {resolveContent(mission, locale, 'name') || mission.name}
                          </Badge>
                        ))}
                      </div>
                    }
                  />
                ))}
              </div>
            )}
          </section>

          <section aria-labelledby="chinese-companies" className="space-y-4">
            <div>
              <h2 id="chinese-companies" className="text-xl font-semibold">
                {t('cnTitle')}
              </h2>
              <p className="text-sm text-muted-foreground">{t('cnHint')}</p>
            </div>
            {chinese.length === 0 ? (
              <p className="rounded-lg border border-dashed p-6 text-sm text-muted-foreground">
                {t('cnEmpty')}
              </p>
            ) : (
              <div className="space-y-3">
                {chinese.map((company) => (
                  <CompanyCard
                    key={company.id}
                    company={company}
                    locale={locale}
                    websiteLabel={t('website')}
                    footer={
                      <p className="pt-1 text-xs text-muted-foreground">
                        {t('interactions', { count: company._count.interactions })}
                      </p>
                    }
                  />
                ))}
              </div>
            )}
          </section>
        </div>
      </main>
      <Footer />
    </div>
  );
}
