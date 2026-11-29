import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getLocale, getTranslations } from 'next-intl/server';
import {
  Building2,
  Car,
  Coffee,
  Handshake,
  Landmark,
  Mic,
  Plane,
  Store,
  Utensils,
  Video
} from 'lucide-react';
import { prisma } from '@/lib/prisma';
import { requireUser } from '@/lib/server';
import { cityName, resolveContent } from '@/lib/i18n';
import { Header } from '@/components/header';
import { Footer } from '@/components/footer';
import { PageHeader } from '@/components/page-header';
import { Badge } from '@/components/ui/badge';
import { EmptyState } from '@/components/empty-state';

const TYPE_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  visita_empresa: Building2,
  reunion_b2b: Handshake,
  feria: Store,
  foro: Mic,
  cultural: Landmark,
  traslado: Car,
  libre: Coffee,
  almuerzo: Utensils,
  cena: Utensils,
  vuelo: Plane
};

function formatDate(d: Date, locale: string): string {
  return new Intl.DateTimeFormat(locale === 'zh-CN' ? 'zh-CN' : 'es-AR', {
    weekday: 'short',
    day: '2-digit',
    month: 'short'
  }).format(d);
}

export default async function MissionAgendaPage({
  params
}: {
  params: { id: string };
}) {
  const user = await requireUser();
  const t = await getTranslations('agenda');
  const tCommon = await getTranslations('common');
  const locale = await getLocale();
  const isAdmin = user.role === 'admin';

  const mission = await prisma.mission.findUnique({
    where: { id: params.id },
    include: {
      agendaDays: {
        orderBy: { date: 'asc' },
        include: {
          activities: {
            orderBy: { startTime: 'asc' },
            include: {
              company: { select: { id: true, name: true, nameZh: true } },
              videoMeeting: { select: { id: true, title: true, titleZh: true, status: true } }
            }
          }
        }
      }
    }
  });

  if (!mission) notFound();
  if (mission.status !== 'published' && !isAdmin) notFound();

  const days = mission.agendaDays;

  return (
    <div className="flex min-h-screen flex-col">
      <Header user={user} pathname="/missions" />
      <main id="main" className="container flex-1 py-8">
        <PageHeader
          title={t('title')}
          subtitle={`${resolveContent(mission, locale, 'name') || mission.name} · ${t('subtitle')}`}
        />

        {days.length === 0 ? (
          <EmptyState title={t('empty')} />
        ) : (
          <ol className="relative space-y-8 border-l-2 border-primary/20 pl-6">
            {days.map((day, i) => (
              <li key={day.id} className="relative">
                <span
                  aria-hidden
                  className="absolute -left-[31px] top-1 flex h-4 w-4 items-center justify-center rounded-full border-2 border-primary bg-background"
                />
                <div className="mb-3 flex flex-wrap items-center gap-2">
                  <h2 className="text-lg font-semibold">
                    {t('day', { n: i + 1 })} — {formatDate(day.date, locale)}
                  </h2>
                  <Badge variant="secondary">{cityName(day.city, locale)}</Badge>
                  <span className="text-sm font-medium text-muted-foreground">
                    {resolveContent(day, locale, 'title') || day.title}
                  </span>
                </div>
                {day.notes ? <p className="mb-3 text-sm text-muted-foreground">{day.notes}</p> : null}

                <ul className="space-y-3">
                  {day.activities.map((a) => {
                    const Icon = TYPE_ICONS[a.type] ?? Building2;
                    return (
                      <li
                        key={a.id}
                        className="flex gap-3 rounded-lg border bg-card p-3"
                      >
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
                          <Icon className="h-4 w-4" aria-hidden />
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-sm font-semibold tabular-nums">
                              {a.startTime}–{a.endTime}
                            </span>
                            <span className="text-sm font-medium">
                              {resolveContent(a, locale, 'title') || a.title}
                            </span>
                            <Badge variant="outline">{t(`type.${a.type}`)}</Badge>
                            {a.required ? (
                              <Badge variant="accent">{t('required')}</Badge>
                            ) : null}
                          </div>
                          {a.description ? (
                            <p className="mt-1 text-sm text-muted-foreground">
                              {a.description}
                            </p>
                          ) : null}
                          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                            {a.location ? <span>{a.location}</span> : null}
                            {a.company ? (
                              <Link
                                href={`/companies/${a.company.id}`}
                                className="font-medium text-primary hover:underline"
                              >
                                {resolveContent(a.company, locale, 'name') || a.company.name}
                              </Link>
                            ) : null}
                            {a.videoMeeting ? (
                              <Link
                                href={`/meetings/${a.videoMeeting.id}`}
                                className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
                              >
                                <Video className="h-3 w-3" aria-hidden />
                                {resolveContent(a.videoMeeting, locale, 'title') || a.videoMeeting.title}
                              </Link>
                            ) : null}
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </li>
            ))}
          </ol>
        )}

        <p className="mt-6 text-xs text-muted-foreground">
          {tCommon('chineseLocalTime')} (UTC+8)
        </p>
      </main>
      <Footer />
    </div>
  );
}
