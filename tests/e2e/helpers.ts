import { PrismaClient, type Role } from '@prisma/client';
import type { Page } from '@playwright/test';

/**
 * Helpers E2E: siembra datos en la BD que usa el servidor Next (portal_citac)
 * y activa el bypass de autenticación mediante cookies `e2e_email`/`e2e_role`.
 * El servidor se inicia con E2E=1 (ver playwright.config.ts).
 */
const databaseUrl =
  process.env.DATABASE_URL ||
  'postgresql://citac:citac@localhost:5432/portal_citac?schema=public';
const baseURL = process.env.E2E_BASE_URL || 'http://localhost:3000';

export const prisma = new PrismaClient({
  datasources: { db: { url: databaseUrl } }
});

export const USERS = {
  admin: 'e2e-admin@citac.test',
  ar: 'e2e-ar@citac.test',
  cn: 'e2e-cn@citac.test',
  viewer: 'e2e-viewer@citac.test'
} as const;

export async function loginAs(page: Page, email: string, role: Role, locale = 'es') {
  await page.context().addCookies([
    { name: 'e2e_email', value: email, url: baseURL },
    { name: 'e2e_role', value: role, url: baseURL },
    { name: 'citac_locale', value: locale, url: baseURL }
  ]);
  // El cliente (api-client.ts y channel-list.tsx) lee el locale de localStorage.
  await page.addInitScript((value) => {
    window.localStorage.setItem('citac_locale', value);
  }, locale);
}

export interface E2eData {
  missionId: string;
  companyId: string;
  channelId: string;
  meetingId: string;
}

/** Datos deterministas e idempotentes para los tests de UI. */
export async function seedE2eData(): Promise<E2eData> {
  // Los tests crean registros nuevos cada corrida: se limpia primero para que
  // la siembra sea idempotente y el catálogo no acumule duplicados.
  await prisma.contactInteraction.deleteMany({
    where: { summary: 'Reunión E2E sobre modelos fundacionales' }
  });
  await prisma.chatChannel.deleteMany({ where: { name: 'canal-e2e-ui' } });
  await prisma.company.deleteMany({ where: { name: 'E2E Nueva Empresa SA' } });

  const admin = await prisma.user.upsert({
    where: { email: USERS.admin },
    update: { role: 'admin', name: 'Admin E2E' },
    create: { email: USERS.admin, name: 'Admin E2E', role: 'admin' }
  });
  const ar = await prisma.user.upsert({
    where: { email: USERS.ar },
    update: { role: 'participante_ar', name: 'Ana AR' },
    create: { email: USERS.ar, name: 'Ana AR', role: 'participante_ar' }
  });
  const cn = await prisma.user.upsert({
    where: { email: USERS.cn },
    update: { role: 'participante_cn', name: 'Li CN', country: 'CN' },
    create: { email: USERS.cn, name: 'Li CN', role: 'participante_cn', country: 'CN' }
  });

  const mission = await prisma.mission.upsert({
    where: { name: 'Misión E2E China 2026' },
    update: {
      nameZh: '2026 中国考察团 E2E',
      status: 'published',
      startDate: new Date('2026-01-01T00:00:00Z'),
      endDate: new Date('2026-12-01T00:00:00Z'),
      cities: ['Shanghai', 'Beijing', 'Shenzhen']
    },
    create: {
      name: 'Misión E2E China 2026',
      nameZh: '2026 中国考察团 E2E',
      status: 'published',
      startDate: new Date('2026-01-01T00:00:00Z'),
      endDate: new Date('2026-12-01T00:00:00Z'),
      cities: ['Shanghai', 'Beijing', 'Shenzhen'],
      createdBy: admin.id
    }
  });

  await prisma.agendaDay.deleteMany({ where: { missionId: mission.id } });
  const day = await prisma.agendaDay.create({
    data: {
      missionId: mission.id,
      date: new Date('2026-11-17T00:00:00Z'),
      city: 'Shanghai',
      title: 'Día 1 — Shanghai',
      titleZh: '第一天 — 上海'
    }
  });
  await prisma.agendaActivity.createMany({
    data: [
      {
        agendaDayId: day.id,
        startTime: '09:00',
        endTime: '10:00',
        title: 'Visita a StepFun',
        titleZh: '参访阶跃星辰',
        type: 'visita_empresa'
      },
      {
        agendaDayId: day.id,
        startTime: '11:00',
        endTime: '12:00',
        title: 'Reunión B2B',
        titleZh: '商务对接会',
        type: 'reunion_b2b'
      }
    ]
  });

  const company = await prisma.company.upsert({
    where: { name: 'E2E StepFun' },
    update: {
      nameZh: '阶跃星辰 E2E',
      sector: 'Inteligencia Artificial',
      description: 'Modelos de lenguaje de gran escala.',
      descriptionZh: '大语言模型。'
    },
    create: {
      name: 'E2E StepFun',
      nameZh: '阶跃星辰 E2E',
      sector: 'Inteligencia Artificial',
      description: 'Modelos de lenguaje de gran escala.',
      descriptionZh: '大语言模型。',
      country: 'CN',
      createdBy: cn.id
    }
  });
  await prisma.product.deleteMany({ where: { companyId: company.id } });
  await prisma.product.create({
    data: {
      companyId: company.id,
      name: 'Step-1 E2E',
      nameZh: 'Step-1 E2E 中文',
      description: 'Modelo multimodal.',
      descriptionZh: '多模态模型。',
      category: 'IA'
    }
  });
  await prisma.missionCompany.upsert({
    where: { missionId_companyId: { missionId: mission.id, companyId: company.id } },
    create: { missionId: mission.id, companyId: company.id },
    update: {}
  });

  await prisma.missionParticipant.upsert({
    where: { missionId_userId: { missionId: mission.id, userId: ar.id } },
    create: { missionId: mission.id, userId: ar.id, status: 'confirmed', confirmedAt: new Date() },
    update: { status: 'confirmed' }
  });

  let directive = await prisma.directive.findFirst({ where: { title: 'Directiva E2E cultural' } });
  if (!directive) {
    directive = await prisma.directive.create({
      data: {
        title: 'Directiva E2E cultural',
        titleZh: '文化指引 E2E',
        category: 'cultural',
        contentMd: '# Cortesía en reuniones',
        contentMdZh: '# 会议礼仪',
        published: true,
        publishedAt: new Date(),
        createdBy: admin.id
      }
    });
  }

  const announcement = await prisma.announcement.findFirst({
    where: { title: 'Anuncio E2E bienvenida' }
  });
  if (!announcement) {
    await prisma.announcement.create({
      data: {
        title: 'Anuncio E2E bienvenida',
        titleZh: '欢迎公告 E2E',
        content: 'Bienvenidos a la misión E2E.',
        contentZh: '欢迎参加 E2E 考察团。',
        createdBy: admin.id
      }
    });
  }

  const meeting = await prisma.videoMeeting.upsert({
    where: { jitsiRoom: 'citac-e2e-reunion' },
    update: { status: 'scheduled', title: 'Reunión E2E con StepFun' },
    create: {
      title: 'Reunión E2E con StepFun',
      titleZh: '与阶跃星辰的 E2E 会议',
      scheduledStart: new Date('2026-11-20T10:00:00Z'),
      scheduledEnd: new Date('2026-11-20T11:00:00Z'),
      jitsiRoom: 'citac-e2e-reunion',
      status: 'scheduled',
      createdBy: admin.id,
      missionId: mission.id,
      participants: { create: { userId: admin.id, role: 'host' } }
    }
  });

  let channel = await prisma.chatChannel.findFirst({
    where: { missionId: mission.id, type: 'general' }
  });
  if (!channel) {
    channel = await prisma.chatChannel.create({
      data: {
        missionId: mission.id,
        name: 'general',
        nameZh: '通用',
        type: 'general',
        createdBy: admin.id
      }
    });
  }
  await prisma.chatMessage.deleteMany({ where: { channelId: channel.id } });
  await prisma.chatMessage.createMany({
    data: [
      { channelId: channel.id, userId: admin.id, body: 'Bienvenidos al canal general E2E' },
      { channelId: channel.id, userId: ar.id, body: 'Listo para la misión 🇦🇷' }
    ]
  });

  return {
    missionId: mission.id,
    companyId: company.id,
    channelId: channel.id,
    meetingId: meeting.id
  };
}
