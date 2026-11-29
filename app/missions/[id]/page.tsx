import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getLocale, getTranslations } from 'next-intl/server';
import { Building2, CalendarDays, MapPin, Users } from 'lucide-react';
import { prisma } from '@/lib/prisma';
import { requireUser } from '@/lib/server';
import { cityName, resolveContent } from '@/lib/i18n';
import { Header } from '@/components/header';
import { Footer } from '@/components/footer';
import { PageHeader } from '@/components/page-header';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { MissionActions } from '@/components/missions/mission-actions';

function formatDate(d: Date, locale: string): string {
  return new Intl.DateTimeFormat(locale === 'zh-CN' ? 'zh-CN' : 'es-AR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  }).format(d);
}

export default async function MissionDetailPage({
  params
}: {
  params: { id: string };
}) {
  const user = await requireUser();
  const t = await getTranslations('missions');
  const tCommon = await getTranslations('common');
  const locale = await getLocale();
  const isAdmin = user.role === 'admin';

  const mission = await prisma.mission.findUnique({
    where: { id: params.id },
    include: {
      participants: {
        where: isAdmin ? {} : { userId: user.id },
        include: { user: { select: { name: true, email: true, orgName: true } } }
      },
      companies: {
        include: { company: { select: { id: true, name: true, nameZh: true, sector: true, logoUrl: true } } }
      }
    }
  });

  if (!mission) notFound();
  if (mission.status !== 'published' && !isAdmin) notFound();

  const myStatus = mission.participants[0]?.status ?? null;

  return (
    <div className="flex min-h-screen flex-col">
      <Header user={user} pathname="/missions" />
      <main id="main" className="container flex-1 py-8">
        <PageHeader
          title={resolveContent(mission, locale, 'name') || mission.name}
          subtitle={`${formatDate(mission.startDate, locale)} → ${formatDate(mission.endDate, locale)}`}
        >
          <Badge
            variant={
              mission.status === 'published'
                ? 'default'
                : mission.status === 'completed'
                  ? 'secondary'
                  : 'outline'
            }
          >
            {t(`status.${mission.status}`)}
          </Badge>
        </PageHeader>

        <div className="grid gap-6 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">
            <Card>
              <CardContent className="space-y-4 p-5">
                <p className="flex items-center gap-2 text-sm text-muted-foreground">
                  <MapPin className="h-4 w-4" aria-hidden />
                  {mission.cities.map((c) => cityName(c, locale)).join(' → ')}
                </p>
                {mission.description ? (
                  <p className="whitespace-pre-line text-sm">{mission.description}</p>
                ) : null}
                <div className="flex flex-wrap gap-2">
                  <Button asChild size="sm">
                    <Link href={`/missions/${mission.id}/agenda`}>
                      <CalendarDays className="h-4 w-4" aria-hidden />
                      {tCommon('seeAll')}
                    </Link>
                  </Button>
                  <Button asChild size="sm" variant="outline">
                    <Link href="/companies">
                      <Building2 className="h-4 w-4" aria-hidden />
                      {t('companies')}
                    </Link>
                  </Button>
                </div>
              </CardContent>
            </Card>

            {isAdmin ? (
              <Card>
                <CardContent className="p-5">
                  <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold">
                    <Users className="h-4 w-4" aria-hidden />
                    {t('participants')} ({mission.participants.length})
                  </h2>
                  {mission.participants.length === 0 ? (
                    <p className="text-sm text-muted-foreground">{tCommon('empty')}</p>
                  ) : (
                    <ul className="divide-y">
                      {mission.participants.map((p) => (
                        <li key={p.id} className="flex items-center justify-between gap-2 py-2">
                          <div>
                            <p className="text-sm font-medium">{p.user.name}</p>
                            <p className="text-xs text-muted-foreground">
                              {p.user.email}
                              {p.user.orgName ? ` · ${p.user.orgName}` : ''}
                            </p>
                          </div>
                          <Badge variant={p.status === 'confirmed' ? 'accent' : 'outline'}>
                            {t(`participantStatus.${p.status}`)}
                          </Badge>
                        </li>
                      ))}
                    </ul>
                  )}
                </CardContent>
              </Card>
            ) : null}

            <Card>
              <CardContent className="p-5">
                <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold">
                  <Building2 className="h-4 w-4" aria-hidden />
                  {t('companies')} ({mission.companies.length})
                </h2>
                {mission.companies.length === 0 ? (
                  <p className="text-sm text-muted-foreground">{tCommon('empty')}</p>
                ) : (
                  <ul className="grid gap-2 sm:grid-cols-2">
                    {mission.companies.map((mc) => (
                      <li key={mc.id}>
                        <Link
                          href={`/companies/${mc.company.id}`}
                          className="block rounded-md border p-3 transition-colors hover:bg-accent/5"
                        >
                          <p className="text-sm font-medium">
                            {resolveContent(mc.company, locale, 'name') || mc.company.name}
                          </p>
                          {mc.company.sector ? (
                            <p className="text-xs text-muted-foreground">{mc.company.sector}</p>
                          ) : null}
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          </div>

          <div className="space-y-4">
            <Card>
              <CardContent className="space-y-3 p-5">
                <h2 className="text-sm font-semibold">{t('yourStatus')}</h2>
                {myStatus ? (
                  <Badge variant={myStatus === 'confirmed' ? 'accent' : 'outline'}>
                    {t(`participantStatus.${myStatus}`)}
                  </Badge>
                ) : (
                  <p className="text-sm text-muted-foreground">{tCommon('none')}</p>
                )}
                <MissionActions
                  missionId={mission.id}
                  role={user.role}
                  myStatus={myStatus}
                  mission={{
                    id: mission.id,
                    name: mission.name,
                    nameZh: mission.nameZh,
                    description: mission.description,
                    descriptionZh: mission.descriptionZh,
                    startDate: mission.startDate.toISOString().slice(0, 10),
                    endDate: mission.endDate.toISOString().slice(0, 10),
                    cities: mission.cities
                  }}
                />
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
