import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getLocale, getTranslations } from 'next-intl/server';
import {
  Building2,
  Globe,
  Mail,
  Package,
  Phone,
  FileText
} from 'lucide-react';
import { prisma } from '@/lib/prisma';
import { requireUser } from '@/lib/server';
import { resolveContent } from '@/lib/i18n';
import { canManageCompany } from '@/lib/rbac';
import { Header } from '@/components/header';
import { Footer } from '@/components/footer';
import { PageHeader } from '@/components/page-header';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/empty-state';
import { CompanyForm } from '@/components/companies/company-form';
import { ProductForm } from '@/components/companies/product-form';

function formatDate(d: Date, locale: string): string {
  return new Intl.DateTimeFormat(locale === 'zh-CN' ? 'zh-CN' : 'es-AR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  }).format(d);
}

export default async function CompanyDetailPage({
  params
}: {
  params: { id: string };
}) {
  const user = await requireUser();
  const t = await getTranslations('companies');
  const tContacts = await getTranslations('contacts');
  const locale = await getLocale();

  const company = await prisma.company.findUnique({
    where: { id: params.id },
    include: {
      products: { orderBy: { createdAt: 'desc' } },
      interactions: {
        orderBy: { date: 'desc' },
        include: { user: { select: { name: true, email: true } } }
      }
    }
  });

  if (!company) notFound();

  const canManage = canManageCompany(user.role, company.createdBy, user.id);
  const showInteractions =
    user.role === 'admin' ||
    user.role === 'participante_cn' ||
    user.id === company.createdBy;

  return (
    <div className="flex min-h-screen flex-col">
      <Header user={user} pathname="/companies" />
      <main id="main" className="container flex-1 py-8">
        <PageHeader
          title={resolveContent(company, locale, 'name') || company.name}
          subtitle={company.sector ?? undefined}
        >
          <Badge variant="outline">{company.country === 'CN' ? '🇨🇳' : '🇦🇷'}</Badge>
        </PageHeader>

        <div className="grid gap-6 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">
            <Card>
              <CardContent className="space-y-4 p-5">
                {company.description ? (
                  <p className="whitespace-pre-line text-sm">
                    {resolveContent(company, locale, 'description') || company.description}
                  </p>
                ) : null}
                <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted-foreground">
                  {company.website ? (
                    <a
                      href={company.website}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 hover:underline"
                    >
                      <Globe className="h-4 w-4" aria-hidden />
                      {t('website')}
                    </a>
                  ) : null}
                  {company.contactEmail ? (
                    <a
                      href={`mailto:${company.contactEmail}`}
                      className="inline-flex items-center gap-1.5 hover:underline"
                    >
                      <Mail className="h-4 w-4" aria-hidden />
                      {company.contactEmail}
                    </a>
                  ) : null}
                  {company.contactPhone ? (
                    <span className="inline-flex items-center gap-1.5">
                      <Phone className="h-4 w-4" aria-hidden />
                      {company.contactPhone}
                    </span>
                  ) : null}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="space-y-4 p-5">
                <div className="flex items-center justify-between">
                  <h2 className="flex items-center gap-2 text-sm font-semibold">
                    <Package className="h-4 w-4" aria-hidden />
                    {t('products')} ({company.products.length})
                  </h2>
                  {canManage ? <ProductForm companyId={company.id} /> : null}
                </div>
                {company.products.length === 0 ? (
                  <p className="text-sm text-muted-foreground">{t('noProducts')}</p>
                ) : (
                  <ul className="grid gap-3 sm:grid-cols-2">
                    {company.products.map((p) => (
                      <li key={p.id} className="rounded-lg border p-4">
                        <div className="flex items-start justify-between gap-2">
                          <p className="font-medium">
                            {resolveContent(p, locale, 'name') || p.name}
                          </p>
                          {p.category ? (
                            <Badge variant="secondary">{p.category}</Badge>
                          ) : null}
                        </div>
                        {p.description ? (
                          <p className="mt-1 text-sm text-muted-foreground">
                            {resolveContent(p, locale, 'description') || p.description}
                          </p>
                        ) : null}
                        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                          {p.priceRange ? <span>{t('priceRange')}: {p.priceRange}</span> : null}
                          {p.datasheetUrl ? (
                            <a
                              href={p.datasheetUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
                            >
                              <FileText className="h-3 w-3" aria-hidden />
                              {t('datasheet')}
                            </a>
                          ) : null}
                        </div>
                        {canManage ? (
                          <div className="mt-2">
                            <ProductForm
                              companyId={company.id}
                              product={p}
                            />
                          </div>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>

            {showInteractions ? (
              <Card>
                <CardContent className="space-y-3 p-5">
                  <h2 className="text-sm font-semibold">
                    {t('interactions')} ({company.interactions.length})
                  </h2>
                  {company.interactions.length === 0 ? (
                    <p className="text-sm text-muted-foreground">{t('noInteractions')}</p>
                  ) : (
                    <ul className="divide-y">
                      {company.interactions.map((i) => (
                        <li key={i.id} className="py-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-medium">
                              {tContacts(`type.${i.type}`)}
                            </span>
                            <span className="text-xs text-muted-foreground">
                              {formatDate(i.date, locale)} · {i.user.name}
                            </span>
                            {i.followUpNeeded ? (
                              <Badge variant="accent">{tContacts('followUp')}</Badge>
                            ) : null}
                          </div>
                          <p className="mt-1 text-sm text-muted-foreground">
                            {resolveContent(i, locale, 'summary') || i.summary}
                          </p>
                        </li>
                      ))}
                    </ul>
                  )}
                  <Button asChild size="sm" variant="outline">
                    <Link href="/contacts">{t('newInteraction')}</Link>
                  </Button>
                </CardContent>
              </Card>
            ) : null}
          </div>

          <div className="space-y-4">
            {canManage ? (
              <Card>
                <CardContent className="p-5">
                  <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold">
                    <Building2 className="h-4 w-4" aria-hidden />
                    {t('editTitle')}
                  </h2>
                  <CompanyForm
                    company={{
                      id: company.id,
                      name: company.name,
                      nameZh: company.nameZh,
                      sector: company.sector,
                      description: company.description,
                      descriptionZh: company.descriptionZh,
                      website: company.website,
                      contactEmail: company.contactEmail,
                      contactPhone: company.contactPhone,
                      logoUrl: company.logoUrl,
                      country: company.country
                    }}
                  />
                </CardContent>
              </Card>
            ) : null}
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
