import { getTranslations } from 'next-intl/server';
import {
  Users,
  Rocket,
  Building2,
  Handshake,
  Video,
  MessageSquare,
  CheckCircle2
} from 'lucide-react';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/server';
import { Header } from '@/components/header';
import { Footer } from '@/components/footer';
import { PageHeader } from '@/components/page-header';
import { Card, CardContent } from '@/components/ui/card';
import Link from 'next/link';
import { Button } from '@/components/ui/button';

export default async function AdminPage() {
  const user = await requireAdmin();
  const t = await getTranslations('admin');

  const [
    users,
    missions,
    publishedMissions,
    confirmedParticipants,
    companies,
    interactions,
    meetings,
    messages
  ] = await Promise.all([
    prisma.user.count(),
    prisma.mission.count(),
    prisma.mission.count({ where: { status: 'published' } }),
    prisma.missionParticipant.count({ where: { status: 'confirmed' } }),
    prisma.company.count(),
    prisma.contactInteraction.count(),
    prisma.videoMeeting.count(),
    prisma.chatMessage.count()
  ]);

  const metrics = [
    { label: t('totalUsers'), value: users, icon: Users },
    { label: t('totalMissions'), value: missions, icon: Rocket },
    { label: t('totalCompanies'), value: companies, icon: Building2 },
    { label: t('totalInteractions'), value: interactions, icon: Handshake },
    { label: t('totalMeetings'), value: meetings, icon: Video },
    { label: t('totalMessages'), value: messages, icon: MessageSquare },
    { label: t('confirmedParticipants'), value: confirmedParticipants, icon: CheckCircle2 }
  ];

  return (
    <div className="flex min-h-screen flex-col">
      <Header user={user} pathname="/admin" />
      <main id="main" className="container flex-1 py-6">
        <PageHeader title={t('title')} subtitle={t('metrics')}>
          <div className="flex gap-2">
            <Button asChild variant="outline" size="sm">
              <Link href="/admin/users">{t('users')}</Link>
            </Button>
            <Button asChild variant="outline" size="sm">
              <Link href="/admin/webhooks">{t('webhooks')}</Link>
            </Button>
          </div>
        </PageHeader>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {metrics.map((m) => (
            <Card key={m.label}>
              <CardContent className="flex items-center gap-3 p-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                  <m.icon className="h-5 w-5 text-primary" aria-hidden />
                </div>
                <div>
                  <p className="text-2xl font-bold tabular-nums">{m.value}</p>
                  <p className="text-xs text-muted-foreground">{m.label}</p>
                </div>
              </CardContent>
            </Card>
          ))}
          <Card>
            <CardContent className="p-4">
              <p className="text-xs text-muted-foreground">
                {t('totalMissions')}: {publishedMissions} {t('publishMission').toLowerCase()}
              </p>
            </CardContent>
          </Card>
        </div>
      </main>
      <Footer />
    </div>
  );
}
