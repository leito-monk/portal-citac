import { getLocale, getTranslations } from 'next-intl/server';
import { Megaphone } from 'lucide-react';
import { prisma } from '@/lib/prisma';
import { requireUser } from '@/lib/server';
import { resolveContent } from '@/lib/i18n';
import { Header } from '@/components/header';
import { Footer } from '@/components/footer';
import { PageHeader } from '@/components/page-header';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { EmptyState } from '@/components/empty-state';
import { AnnouncementForm } from '@/components/announcements/announcement-form';
import { AnnouncementActions } from '@/components/announcements/announcement-actions';

function formatDate(d: Date, locale: string): string {
  return new Intl.DateTimeFormat(locale === 'zh-CN' ? 'zh-CN' : 'es-AR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  }).format(d);
}

export default async function AnnouncementsPage() {
  const user = await requireUser();
  const t = await getTranslations('announcements');
  const locale = await getLocale();
  const isAdmin = user.role === 'admin';

  const [announcements, missions] = await Promise.all([
    prisma.announcement.findMany({
      orderBy: { publishedAt: 'desc' },
      include: { mission: { select: { id: true, name: true, nameZh: true } } }
    }),
    prisma.mission.findMany({
      orderBy: { startDate: 'desc' },
      select: { id: true, name: true, nameZh: true }
    })
  ]);

  return (
    <div className="flex min-h-screen flex-col">
      <Header user={user} pathname="/announcements" />
      <main id="main" className="container flex-1 py-8">
        <PageHeader title={t('title')} subtitle={t('subtitle')}>
          {isAdmin ? <AnnouncementForm missions={missions} /> : null}
        </PageHeader>

        {announcements.length === 0 ? (
          <EmptyState title={t('empty')} />
        ) : (
          <div className="space-y-4">
            {announcements.map((a) => (
              <Card key={a.id}>
                <CardContent className="space-y-3 p-5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Megaphone className="h-4 w-4 text-primary" aria-hidden />
                    <h2 className="text-base font-semibold">
                      {resolveContent(a, locale, 'title') || a.title}
                    </h2>
                    {a.mission ? (
                      <Badge variant="secondary">
                        {resolveContent(a.mission, locale, 'name') || a.mission.name}
                      </Badge>
                    ) : (
                      <Badge variant="outline">{t('noMission')}</Badge>
                    )}
                  </div>
                  <p className="whitespace-pre-line text-sm leading-relaxed">
                    {resolveContent(a, locale, 'content') || a.content}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {t('publishedAt', { date: formatDate(a.publishedAt, locale) })}
                  </p>
                  {isAdmin ? (
                    <AnnouncementActions
                      announcement={{ id: a.id, title: a.title, titleZh: a.titleZh, content: a.content, contentZh: a.contentZh, missionId: a.missionId }}
                      missions={missions}
                    />
                  ) : null}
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
