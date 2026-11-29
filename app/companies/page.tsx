import Link from 'next/link';
import { getLocale, getTranslations } from 'next-intl/server';
import { Building2, Package } from 'lucide-react';
import { prisma } from '@/lib/prisma';
import { requireUser } from '@/lib/server';
import { resolveContent } from '@/lib/i18n';
import { Header } from '@/components/header';
import { Footer } from '@/components/footer';
import { PageHeader } from '@/components/page-header';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/empty-state';
import { CompanyForm } from '@/components/companies/company-form';

export default async function CompaniesPage() {
  const user = await requireUser();
  const t = await getTranslations('companies');
  const locale = await getLocale();

  const companies = await prisma.company.findMany({
    orderBy: { createdAt: 'desc' },
    include: { _count: { select: { products: true, interactions: true } } }
  });

  const canCreate = user.role === 'admin' || user.role === 'participante_cn';

  return (
    <div className="flex min-h-screen flex-col">
      <Header user={user} pathname="/companies" />
      <main id="main" className="container flex-1 py-8">
        <PageHeader title={t('title')} subtitle={t('subtitle')}>
          {canCreate ? <CompanyForm /> : null}
        </PageHeader>

        {companies.length === 0 ? (
          <EmptyState title={t('empty')} />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {companies.map((c) => (
              <Card key={c.id} className="transition-shadow hover:shadow-md">
                <CardContent className="space-y-3 p-5">
                  <div className="flex items-start gap-3">
                    {c.logoUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={c.logoUrl}
                        alt=""
                        className="h-10 w-10 rounded-md object-contain"
                      />
                    ) : (
                      <span className="flex h-10 w-10 items-center justify-center rounded-md bg-primary/10 text-primary">
                        <Building2 className="h-5 w-5" aria-hidden />
                      </span>
                    )}
                    <div className="min-w-0">
                      <Link
                        href={`/companies/${c.id}`}
                        className="block truncate font-semibold hover:underline"
                      >
                        {resolveContent(c, locale, 'name')}
                      </Link>
                      {c.sector ? (
                        <p className="text-xs text-muted-foreground">{c.sector}</p>
                      ) : null}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <span className="inline-flex items-center gap-1">
                      <Package className="h-3.5 w-3.5" aria-hidden />
                      {c._count.products} {t('products').toLowerCase()}
                    </span>
                    <Badge variant="outline">{c.country === 'CN' ? '🇨🇳' : '🇦🇷'}</Badge>
                  </div>
                  <Button asChild size="sm" variant="outline" className="w-full">
                    <Link href={`/companies/${c.id}`}>{t('contact')}</Link>
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
