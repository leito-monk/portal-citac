import Link from 'next/link';
import { getLocale, getTranslations } from 'next-intl/server';
import { CalendarDays, MessagesSquare, PhoneCall, Video } from 'lucide-react';
import { prisma } from '@/lib/prisma';
import { requireUser } from '@/lib/server';
import { Header } from '@/components/header';
import { Footer } from '@/components/footer';
import { PageHeader } from '@/components/page-header';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/empty-state';
import { cityName, resolveContent } from '@/lib/i18n';

function formatDate(d: Date, locale: string): string {
  return new Intl.DateTimeFormat(locale === 'zh-CN' ? 'zh-CN' : 'es-AR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  }).format(d);
}

export default async function DashboardPage() {
  const user = await requireUser();
  const t = await getTranslations('dashboard');
  const tCommon = await getTranslations('common');
  const locale = await getLocale();

  const [missions, meetings, interactions, announcements] = await Promise.all([
    prisma.mission.findMany({
      where: { status: 'published' },
      orderBy: { startDate: 'asc' },
      take: 3
    }),
    prisma.videoMeeting.findMany({
      where: {
        status: { in: ['scheduled', 'live'] },
        OR: [
          { createdBy: user.id },
          { participants: { some: { userId: user.id } } }
        ]
      },
      orderBy: { scheduledStart: 'asc' },
      take: 5,
      include: { mission: { select: { name: true, nameZh: true } } }
    }),
    prisma.contactInteraction.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: 'desc' },
      take: 5,
      include: { company: { select: { name: true, nameZh: true } } }
    }),
    prisma.announcement.findMany({
      orderBy: { publishedAt: 'desc' },
      take: 5,
      include: { mission: { select: { name: true, nameZh: true } } }
    })
  ]);

  const nextMission = missions[0];
  const daysLeft = nextMission
    ? Math.max(0, Math.ceil((nextMission.startDate.getTime() - Date.now()) / 86400000))
    : null;

  return (
    <div className="flex min-h-screen flex-col">
      <Header user={user} pathname="/dashboard" />
      <main id="main" className="container flex-1 py-8">
        <PageHeader title={t('greeting', { name: user.name || user.email })} />

        <div className="grid gap-6 lg:grid-cols-3">
          {/* Próxima misión */}
          <Card className="lg:col-span-2">
            <CardHeader className="flex-row items-center justify-between space-y-0">
              <CardTitle className="flex items-center gap-2">
                <CalendarDays className="h-5 w-5 text-citac-red" aria-hidden />
                {t('nextMission')}
              </CardTitle>
              {nextMission ? (
                <Button asChild variant="outline" size="sm">
                  <Link href={`/missions/${nextMission.id}/agenda`}>{tCommon('seeAll')}</Link>
                </Button>
              ) : null}
            </CardHeader>
            <CardContent>
              {nextMission ? (
                <div className="space-y-3">
                  <Link
                    href={`/missions/${nextMission.id}`}
                    className="text-lg font-semibold hover:underline"
                  >
                    {resolveContent(nextMission, locale, 'name')}
                  </Link>
                  <p className="text-sm text-muted-foreground">
                    {t('missionDates', {
                      start: formatDate(nextMission.startDate, locale),
                      end: formatDate(nextMission.endDate, locale)
                    })}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {t('cities')}: {nextMission.cities.map((c) => cityName(c, locale)).join(' → ')}
                  </p>
                  {daysLeft !== null && daysLeft > 0 ? (
                    <Badge variant="accent">{t('daysLeft', { count: daysLeft })}</Badge>
                  ) : null}
                </div>
              ) : (
                <EmptyState title={tCommon('empty')} />
              )}
            </CardContent>
          </Card>

          {/* Acciones rápidas */}
          <Card>
            <CardHeader>
              <CardTitle>{t('quickActions')}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <Button asChild variant="outline" className="w-full justify-start">
                <Link href="/contacts">
                  <PhoneCall aria-hidden />
                  {t('newInteraction')}
                </Link>
              </Button>
              <Button asChild variant="outline" className="w-full justify-start">
                <Link href="/chat">
                  <MessagesSquare aria-hidden />
                  {t('openChat')}
                </Link>
              </Button>
              {nextMission ? (
                <Button asChild variant="outline" className="w-full justify-start">
                  <Link href={`/missions/${nextMission.id}/agenda`}>
                    <CalendarDays aria-hidden />
                    {t('viewAgenda')}
                  </Link>
                </Button>
              ) : null}
            </CardContent>
          </Card>

          {/* Reuniones próximas */}
          <Card>
            <CardHeader className="flex-row items-center justify-between space-y-0">
              <CardTitle className="flex items-center gap-2">
                <Video className="h-5 w-5 text-citac-red" aria-hidden />
                {t('upcomingMeetings')}
              </CardTitle>
              <Button asChild variant="ghost" size="sm">
                <Link href="/meetings">{tCommon('seeAll')}</Link>
              </Button>
            </CardHeader>
            <CardContent>
              {meetings.length === 0 ? (
                <EmptyState title={t('noMeetings')} />
              ) : (
                <ul className="space-y-3">
                  {meetings.map((m) => (
                    <li key={m.id}>
                      <Link
                        href={`/meetings/${m.id}`}
                        className="block rounded-md border p-3 transition-colors hover:bg-accent/5"
                      >
                        <p className="font-medium">{resolveContent(m, locale, 'title')}</p>
                        <p className="text-xs text-muted-foreground">
                          {new Intl.DateTimeFormat(locale === 'zh-CN' ? 'zh-CN' : 'es-AR', {
                            day: '2-digit',
                            month: 'short',
                            hour: '2-digit',
                            minute: '2-digit'
                          }).format(m.scheduledStart)}
                          {m.mission ? ` · ${resolveContent(m.mission, locale, 'name')}` : ''}
                        </p>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          {/* Interacciones recientes */}
          <Card>
            <CardHeader className="flex-row items-center justify-between space-y-0">
              <CardTitle>{t('recentInteractions')}</CardTitle>
              <Button asChild variant="ghost" size="sm">
                <Link href="/contacts">{tCommon('seeAll')}</Link>
              </Button>
            </CardHeader>
            <CardContent>
              {interactions.length === 0 ? (
                <EmptyState title={t('noInteractions')} />
              ) : (
                <ul className="space-y-3">
                  {interactions.map((i) => (
                    <li key={i.id}>
                      <Link
                        href={`/contacts?focus=${i.id}`}
                        className="block rounded-md border p-3 transition-colors hover:bg-accent/5"
                      >
                        <p className="font-medium">{i.company.nameZh && locale === 'zh-CN' ? i.company.nameZh : i.company.name}</p>
                        <p className="line-clamp-1 text-xs text-muted-foreground">{i.summary}</p>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          {/* Anuncios */}
          <Card>
            <CardHeader className="flex-row items-center justify-between space-y-0">
              <CardTitle>{t('announcements')}</CardTitle>
              <Button asChild variant="ghost" size="sm">
                <Link href="/announcements">{tCommon('seeAll')}</Link>
              </Button>
            </CardHeader>
            <CardContent>
              {announcements.length === 0 ? (
                <EmptyState title={t('noAnnouncements')} />
              ) : (
                <ul className="space-y-3">
                  {announcements.map((a) => (
                    <li key={a.id} className="rounded-md border p-3">
                      <p className="font-medium">{resolveContent(a, locale, 'title')}</p>
                      <p className="line-clamp-2 text-xs text-muted-foreground">
                        {locale === 'zh-CN' && a.contentZh ? a.contentZh : a.content}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>
      </main>
      <Footer />
    </div>
  );
}
