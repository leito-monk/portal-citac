import Link from 'next/link';
import { getLocale, getTranslations } from 'next-intl/server';
import { Building2, CalendarDays, Users } from 'lucide-react';
import { prisma } from '@/lib/prisma';
import { requireUser } from '@/lib/server';
import { cityName, resolveContent } from '@/lib/i18n';
import { Header } from '@/components/header';
import { Footer } from '@/components/footer';
import { PageHeader } from '@/components/page-header';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/empty-state';
import { MissionCreateForm } from '@/components/missions/mission-create-form';

function formatDate(d: Date, locale: string): string {
  return new Intl.DateTimeFormat(locale === 'zh-CN' ? 'zh-CN' : 'es-AR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  }).format(d);
}

export default async function MissionsPage() {
  const user = await requireUser();
  const t = await getTranslations('missions');
  const tCommon = await getTranslations('common');
  const locale = await getLocale();
  const isAdmin = user.role === 'admin';

  const missions = await prisma.mission.findMany({
    where: isAdmin ? {} : { status: 'published' },
    orderBy: { startDate: 'desc' },
    include: {
      _count: { select: { participants: true, companies: true } },
      participants: {
        where: { userId: user.id },
        select: { status: true }
      }
    }
  });

  return (
    <div className="flex min-h-screen flex-col">
      <Header user={user} pathname="/missions" />
      <main id="main" className="container flex-1 py-8">
        <PageHeader title={t('title')} subtitle={t('subtitle')}>
          {isAdmin ? <MissionCreateForm /> : null}
        </PageHeader>

        {missions.length === 0 ? (
          <EmptyState title={t('empty')} />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {missions.map((m) => {
              const myStatus = m.participants[0]?.status;
              return (
                <Card key={m.id} className="transition-shadow hover:shadow-md">
                  <CardContent className="space-y-3 p-5">
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        href={`/missions/${m.id}`}
                        className="font-semibold hover:underline"
                      >
                        {resolveContent(m, locale, 'name')}
                      </Link>
                      <Badge
                        variant={
                          m.status === 'published'
                            ? 'default'
                            : m.status === 'completed'
                              ? 'secondary'
                              : 'outline'
                        }
                      >
                        {t(`status.${m.status}`)}
                      </Badge>
                    </div>
                    <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
                      <CalendarDays className="h-4 w-4" aria-hidden />
                      {formatDate(m.startDate, locale)} — {formatDate(m.endDate, locale)}
                    </p>
                    <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
                      <Building2 className="h-4 w-4" aria-hidden />
                      {m.cities.map((c) => cityName(c, locale)).join(' → ')}
                    </p>
                    <div className="flex items-center justify-between">
                      <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
                        <Users className="h-4 w-4" aria-hidden />
                        {m._count.participants} {t('participants').toLowerCase()} ·{' '}
                        {m._count.companies} {t('companies').toLowerCase()}
                      </p>
                      {myStatus ? (
                        <Badge variant={myStatus === 'confirmed' ? 'accent' : 'outline'}>
                          {t(`participantStatus.${myStatus}`)}
                        </Badge>
                      ) : null}
                    </div>
                    <div className="flex gap-2 pt-1">
                      <Button asChild size="sm" variant="outline">
                        <Link href={`/missions/${m.id}`}>{t('details')}</Link>
                      </Button>
                      <Button asChild size="sm">
                        <Link href={`/missions/${m.id}/agenda`}>{tCommon('seeAll')}</Link>
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
