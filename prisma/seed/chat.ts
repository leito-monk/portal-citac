import { PrismaClient } from '@prisma/client';
import type { SeedUsers } from './users';
import type { SeedCompanies } from './companies';
import type { SeedMission } from './mission';

/** Crea 2 canales de chat (general + empresa) con miembros y 5 mensajes de ejemplo. */
export async function seedChat(
  prisma: PrismaClient,
  users: SeedUsers,
  companies: SeedCompanies,
  mission: SeedMission
): Promise<void> {
  const allUsers = [users.admin, users.ar1, users.ar2, users.ar3, users.cn1, users.cn2, users.cn3];

  // ─── Canal general ────────────────────────────────────────────────────────
  const general = await prisma.chatChannel.upsert({
    where: { id: 'seed-channel-general' },
    update: { name: 'general', nameZh: '综合', type: 'general' },
    create: {
      id: 'seed-channel-general',
      missionId: mission.missionId,
      name: 'general',
      nameZh: '综合',
      type: 'general',
      createdBy: users.admin
    }
  });
  for (const userId of allUsers) {
    await prisma.chatChannelMember.upsert({
      where: { channelId_userId: { channelId: general.id, userId } },
      update: {},
      create: { channelId: general.id, userId, role: userId === users.admin ? 'admin' : 'member' }
    });
  }

  // ─── Canal empresa (StepFun) ─────────────────────────────────────────────
  const stepfunCh = await prisma.chatChannel.upsert({
    where: { id: 'seed-channel-stepfun' },
    update: { name: 'stepfun', nameZh: '阶跃星辰', type: 'company', companyId: companies.stepfun },
    create: {
      id: 'seed-channel-stepfun',
      missionId: mission.missionId,
      name: 'stepfun',
      nameZh: '阶跃星辰',
      type: 'company',
      companyId: companies.stepfun,
      createdBy: users.cn1
    }
  });
  for (const userId of [users.admin, users.ar1, users.ar2, users.cn1]) {
    await prisma.chatChannelMember.upsert({
      where: { channelId_userId: { channelId: stepfunCh.id, userId } },
      update: {},
      create: { channelId: stepfunCh.id, userId, role: userId === users.cn1 ? 'admin' : 'member' }
    });
  }

  // ─── Mensajes de ejemplo (5 en total) ────────────────────────────────────
  await prisma.chatMessage.deleteMany({ where: { channelId: { in: [general.id, stepfunCh.id] } } });

  const m1 = await prisma.chatMessage.create({
    data: {
      channelId: general.id,
      userId: users.admin,
      body: '¡Hola a todos! La misión está confirmada. Revisen la agenda en el portal. 大家好！考察团已确认，请查看门户中的行程。',
      createdAt: new Date('2026-10-21T14:00:00Z'),
      reactions: { '👍': [users.ar1, users.cn1] }
    }
  });
  await prisma.chatMessage.create({
    data: {
      channelId: general.id,
      userId: users.ar1,
      body: '¡Excelente! ¿Alguien ya tiene la visa lista? 太好了！有人已经办好签证了吗？',
      replyTo: m1.id,
      createdAt: new Date('2026-10-21T14:12:00Z')
    }
  });
  await prisma.chatMessage.create({
    data: {
      channelId: general.id,
      userId: users.cn2,
      body: 'Mi visa está lista. 我的签证已经办好了。',
      createdAt: new Date('2026-10-21T15:03:00Z'),
      reactions: { '✅': [users.admin] }
    }
  });
  await prisma.chatMessage.create({
    data: {
      channelId: stepfunCh.id,
      userId: users.cn1,
      body: 'StepFun confirmó la visita del 19/11 a las 09:30 (hora local). 阶跃星辰确认11月19日上午9:30（当地时间）参观。',
      createdAt: new Date('2026-10-22T02:30:00Z')
    }
  });
  await prisma.chatMessage.create({
    data: {
      channelId: stepfunCh.id,
      userId: users.ar1,
      body: 'Perfecto, ¿necesitamos llevar la documentación de la empresa? 好的，我们需要带公司文件吗？',
      createdAt: new Date('2026-10-22T02:45:00Z'),
      reactions: { '🇦🇷': [users.cn1] }
    }
  });
}
