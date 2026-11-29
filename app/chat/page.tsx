import { getTranslations } from 'next-intl/server';
import { prisma } from '@/lib/prisma';
import { requireUser } from '@/lib/server';
import { Header } from '@/components/header';
import { Footer } from '@/components/footer';
import { PageHeader } from '@/components/page-header';
import { ChatRoom } from '@/components/chat/chat-room';
import type { ChatCompany, ChatMission } from '@/components/chat/types';

export default async function ChatPage() {
  const user = await requireUser();
  const t = await getTranslations('chat');
  const isAdmin = user.role === 'admin';

  const missions = await prisma.mission.findMany({
    where: isAdmin ? {} : { status: 'published' },
    orderBy: { startDate: 'desc' },
    select: {
      id: true,
      name: true,
      nameZh: true,
      chatChannels: {
        orderBy: { createdAt: 'asc' },
        select: { id: true, name: true, nameZh: true, type: true, companyId: true }
      }
    }
  });

  const chatMissions: ChatMission[] = missions
    .map((m) => ({
      id: m.id,
      name: m.name,
      nameZh: m.nameZh,
      channels: m.chatChannels.map((c) => ({
        id: c.id,
        name: c.name,
        nameZh: c.nameZh,
        type: c.type as ChatMission['channels'][number]['type'],
        companyId: c.companyId
      }))
    }))
    .filter((m) => m.channels.length > 0);

  // Solo se muestran empresas para el formulario de creación de canales (admin).
  const companies: ChatCompany[] = isAdmin
    ? await prisma.company.findMany({
        orderBy: { name: 'asc' },
        select: { id: true, name: true, nameZh: true }
      })
    : [];

  const socketUrl = process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:3001';

  return (
    <div className="flex min-h-screen flex-col">
      <Header user={user} pathname="/chat" />
      <main id="main" className="container flex-1 py-6">
        <PageHeader title={t('title')} subtitle={t('subtitle')} />
        <ChatRoom
          missions={chatMissions}
          companies={companies}
          user={{ id: user.id, name: user.name ?? null, role: user.role }}
          socketUrl={socketUrl}
        />
      </main>
      <Footer />
    </div>
  );
}
