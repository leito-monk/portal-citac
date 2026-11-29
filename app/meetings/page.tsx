import { getLocale, getTranslations } from 'next-intl/server';
import { CalendarClock, Video } from 'lucide-react';
import Link from 'next/link';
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
import { MeetingForm } from '@/components/meetings/meeting-form';

function formatDate(d: Date, locale: string): string {
  return new Intl.DateTimeFormat(locale === 'zh-CN' ? 'zh-CN' : 'es-AR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  }).format(d);
}

const STATUS_VARIANTS: Record<string, 'default' | 'accent' | 'secondary' | 'destructive' | 'outline'> = {
  scheduled: 'secondary',
  live: 'accent',
  completed: 'default',
  cancelled: 'destructive'
};

export default async function MeetingsPage() {
  const user = await requireUser();
  const t = await getTranslations('meetings');
  const locale = await getLocale();
  const canCreate = user.role === 'admin' || user.role === 'participante_ar';

  const where =
    user.role === 'admin'
      ? {}
      : {
          OR: [
            { createdBy: user.id },
            { participants: { some: { userId: user.id } } }
          ]
        };

  const meetings = await prisma.videoMeeting.findMany({
    where,
    orderBy: { scheduledStart: 'desc' },
    include: {
      participants: { include: { user: { select: { id: true, name: true, email: true } } } },
      mission: { select: { id: true, name: true, nameZh: true } }
    }
  });

  return (
    <div className="flex min-h-screen flex-col">
      <Header user={user} pathname="/meetings" />
      <main id="main" className="container flex-1 py-8">
        <PageHeader title={t('title')} subtitle={t('subtitle')}>
          {canCreate ? <MeetingForm /> : null}
        </PageHeader>

        {meetings.length === 0 ? (
          <EmptyState title={t('empty')} icon={<Video className="h-8 w-8" aria-hidden />} />
        ) : (
          <div className="space-y-3">
            {meetings.map((m) => (
              <Card key={m.id}>
                <CardContent className="flex flex-wrap items-center justify-between gap-3 p-4">
                  <div className="flex items-center gap-3">
                    <CalendarClock className="h-5 w-5 text-primary" aria-hidden />
                    <div>
                      <Link
                        href={`/meetings/${m.id}`}
                        className="font-medium hover:underline"
                      >
                        {resolveContent(m, locale, 'title') || m.title}
                      </Link>
                      <p className="text-xs text-muted-foreground">
                        {formatDate(m.scheduledStart, locale)} — {formatDate(m.scheduledEnd, locale)}
                        {m.mission ? ` · ${resolveContent(m.mission, locale, 'name') || m.mission.name}` : ''}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={STATUS_VARIANTS[m.status] || 'outline'}>
                      {t(`status.${m.status}`)}
                    </Badge>
                    <span className="text-xs text-muted-foreground">
                      {m.participants.length} {t('participants').toLowerCase()}
                    </span>
                  </div>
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
