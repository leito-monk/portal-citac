import { notFound } from 'next/navigation';
import { getLocale, getTranslations } from 'next-intl/server';
import { CalendarClock, MapPin, Video } from 'lucide-react';
import { prisma } from '@/lib/prisma';
import { requireUser } from '@/lib/server';
import { resolveContent } from '@/lib/i18n';
import { Header } from '@/components/header';
import { Footer } from '@/components/footer';
import { PageHeader } from '@/components/page-header';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { MeetingActions } from '@/components/meetings/meeting-actions';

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

export default async function MeetingDetailPage({ params }: { params: { id: string } }) {
  const user = await requireUser();
  const t = await getTranslations('meetings');
  const tChat = await getTranslations('chat');
  const locale = await getLocale();

  const meeting = await prisma.videoMeeting.findUnique({
    where: { id: params.id },
    include: {
      participants: { include: { user: { select: { id: true, name: true, email: true } } } },
      mission: { select: { id: true, name: true, nameZh: true } }
    }
  });

  if (!meeting) notFound();

  const isParticipant =
    meeting.createdBy === user.id ||
    meeting.participants.some((p) => p.userId === user.id);
  if (!isParticipant && user.role !== 'admin') notFound();

  const canManage = meeting.createdBy === user.id || user.role === 'admin';
  const allUsers = await prisma.user.findMany({
    select: { id: true, name: true, email: true },
    orderBy: { name: 'asc' }
  });

  return (
    <div className="flex min-h-screen flex-col">
      <Header user={user} pathname="/meetings" />
      <main id="main" className="container flex-1 py-8">
        <PageHeader
          title={resolveContent(meeting, locale, 'title') || meeting.title}
          subtitle={
            meeting.mission
              ? resolveContent(meeting.mission, locale, 'name') || meeting.mission.name
              : undefined
          }
        >
          <Badge variant={STATUS_VARIANTS[meeting.status] || 'outline'}>
            {t(`status.${meeting.status}`)}
          </Badge>
        </PageHeader>

        <div className="grid gap-4 lg:grid-cols-3">
          <div className="space-y-4 lg:col-span-2">
            <Card>
              <CardContent className="space-y-3 p-5">
                <div className="flex flex-wrap items-center gap-4 text-sm">
                  <span className="flex items-center gap-1.5">
                    <CalendarClock className="h-4 w-4 text-primary" aria-hidden />
                    {formatDate(meeting.scheduledStart, locale)} — {formatDate(meeting.scheduledEnd, locale)}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <Video className="h-4 w-4 text-primary" aria-hidden />
                    {t('room')}: <code className="rounded bg-muted px-1.5 py-0.5 text-xs">{meeting.jitsiRoom}</code>
                  </span>
                </div>
                <p className="text-xs text-muted-foreground">{t('localTimeNote')} (UTC+8)</p>

                {meeting.description || meeting.descriptionZh ? (
                  <>
                    <Separator />
                    <p className="whitespace-pre-line text-sm leading-relaxed">
                      {resolveContent(meeting, locale, 'description') || meeting.description}
                    </p>
                  </>
                ) : null}

                <Separator />
                <MeetingActions
                  meetingId={meeting.id}
                  status={meeting.status}
                  canManage={canManage}
                  users={allUsers}
                />
              </CardContent>
            </Card>

            {meeting.recordingUrl ? (
              <Card>
                <CardContent className="p-5">
                  <h2 className="mb-2 text-sm font-semibold">{t('recording')}</h2>
                  <a
                    href={meeting.recordingUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm text-primary underline"
                  >
                    {meeting.recordingUrl}
                  </a>
                </CardContent>
              </Card>
            ) : null}
          </div>

          <div className="space-y-4">
            <Card>
              <CardContent className="p-5">
                <h2 className="mb-3 text-sm font-semibold">
                  {t('participants')} ({meeting.participants.length})
                </h2>
                {meeting.participants.length === 0 ? (
                  <p className="text-sm text-muted-foreground">—</p>
                ) : (
                  <ul className="space-y-2">
                    {meeting.participants.map((p) => (
                      <li key={p.id} className="flex items-center gap-2">
                        <Avatar className="h-7 w-7">
                          <AvatarFallback className="text-xs">
                            {(p.user.name || p.user.email || '?').slice(0, 2).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm">
                            {p.user.name || p.user.email}
                            {p.userId === user.id ? ` (${tChat('you')})` : ''}
                          </p>
                          <p className="text-xs text-muted-foreground">{t(`role.${p.role}`)}</p>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
