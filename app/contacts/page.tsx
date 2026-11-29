import { getLocale, getTranslations } from 'next-intl/server';
import { CalendarClock } from 'lucide-react';
import { prisma } from '@/lib/prisma';
import { requireUser } from '@/lib/server';
import { resolveContent } from '@/lib/i18n';
import { Header } from '@/components/header';
import { Footer } from '@/components/footer';
import { PageHeader } from '@/components/page-header';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { EmptyState } from '@/components/empty-state';
import { InteractionForm } from '@/components/contacts/interaction-form';
import { InteractionActions } from '@/components/contacts/interaction-actions';

function formatDate(d: Date, locale: string): string {
  return new Intl.DateTimeFormat(locale === 'zh-CN' ? 'zh-CN' : 'es-AR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  }).format(d);
}

export default async function ContactsPage() {
  const user = await requireUser();
  const t = await getTranslations('contacts');
  const locale = await getLocale();
  const isAdmin = user.role === 'admin';

  const [interactions, companies] = await Promise.all([
    prisma.contactInteraction.findMany({
      where: isAdmin ? {} : { userId: user.id },
      orderBy: { date: 'desc' },
      include: {
        company: { select: { id: true, name: true, nameZh: true, logoUrl: true } },
        mission: { select: { id: true, name: true, nameZh: true } },
        user: { select: { name: true, email: true } }
      }
    }),
    prisma.company.findMany({
      orderBy: { name: 'asc' },
      select: { id: true, name: true, nameZh: true }
    })
  ]);

  return (
    <div className="flex min-h-screen flex-col">
      <Header user={user} pathname="/contacts" />
      <main id="main" className="container flex-1 py-8">
        <PageHeader title={t('title')} subtitle={t('subtitle')}>
          <InteractionForm companies={companies} />
        </PageHeader>

        {interactions.length === 0 ? (
          <EmptyState title={t('empty')} />
        ) : (
          <div className="space-y-3">
            {interactions.map((i) => (
              <Card key={i.id}>
                <CardContent className="space-y-2 p-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="default">{t(`type.${i.type}`)}</Badge>
                    <a
                      href={`/companies/${i.company.id}`}
                      className="text-sm font-medium hover:underline"
                    >
                      {resolveContent(i.company, locale, 'name') || i.company.name}
                    </a>
                    <span className="text-xs text-muted-foreground">
                      {formatDate(i.date, locale)}
                    </span>
                    {isAdmin ? (
                      <span className="text-xs text-muted-foreground">
                        · {i.user.name}
                      </span>
                    ) : null}
                    {i.followUpNeeded ? (
                      <Badge variant="accent">
                        <CalendarClock className="h-3 w-3" aria-hidden />
                        {t('followUp')}
                        {i.followUpDate ? ` · ${formatDate(i.followUpDate, locale)}` : ''}
                      </Badge>
                    ) : null}
                  </div>
                  <p className="text-sm">
                    {resolveContent(i, locale, 'summary') || i.summary}
                  </p>
                  {i.notes ? (
                    <p className="text-xs text-muted-foreground">{i.notes}</p>
                  ) : null}
                  <InteractionActions
                    interaction={{
                      id: i.id,
                      companyId: i.companyId,
                      type: i.type,
                      date: i.date.toISOString(),
                      summary: i.summary,
                      summaryZh: i.summaryZh,
                      followUpNeeded: i.followUpNeeded,
                      followUpDate: i.followUpDate ? i.followUpDate.toISOString() : null,
                      notes: i.notes,
                      missionId: i.missionId
                    }}
                  />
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
