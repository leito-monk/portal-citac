import { PrismaClient } from '@prisma/client';
import type { SeedUsers } from './users';
import type { SeedCompanies } from './companies';

export interface SeedMission {
  missionId: string;
}

/** Crea la misión "Misión Tecnológica a China 2026" (17/11–01/12), sus participantes y empresas. */
export async function seedMission(
  prisma: PrismaClient,
  users: SeedUsers,
  companies: SeedCompanies
): Promise<SeedMission> {
  const mission = await prisma.mission.upsert({
    where: { name: 'Misión Tecnológica a China 2026' },
    update: {
      nameZh: '2026年中国科技考察团',
      description:
        'Misión tecnológica de empresas argentinas a China: Shanghái, Pekín y Shenzhen. Visitas a empresas, reuniones B2B, ferias y actividades culturales.',
      descriptionZh:
        '阿根廷企业中国科技考察团：上海、北京、深圳。企业参观、B2B会议、展会和文化活动。',
      startDate: new Date('2026-11-17T00:00:00Z'),
      endDate: new Date('2026-12-01T00:00:00Z'),
      cities: ['Shanghai', 'Beijing', 'Shenzhen'],
      status: 'published'
    },
    create: {
      name: 'Misión Tecnológica a China 2026',
      nameZh: '2026年中国科技考察团',
      description:
        'Misión tecnológica de empresas argentinas a China: Shanghái, Pekín y Shenzhen. Visitas a empresas, reuniones B2B, ferias y actividades culturales.',
      descriptionZh:
        '阿根廷企业中国科技考察团：上海、北京、深圳。企业参观、B2B会议、展会和文化活动。',
      startDate: new Date('2026-11-17T00:00:00Z'),
      endDate: new Date('2026-12-01T00:00:00Z'),
      cities: ['Shanghai', 'Beijing', 'Shenzhen'],
      status: 'published',
      createdBy: users.admin
    }
  });

  // Participantes confirmados (3 AR + 3 CN).
  const participants = [users.ar1, users.ar2, users.ar3, users.cn1, users.cn2, users.cn3];
  for (const userId of participants) {
    await prisma.missionParticipant.upsert({
      where: { missionId_userId: { missionId: mission.id, userId } },
      update: { status: 'confirmed', confirmedAt: new Date('2026-10-01T12:00:00Z') },
      create: {
        missionId: mission.id,
        userId,
        status: 'confirmed',
        confirmedAt: new Date('2026-10-01T12:00:00Z')
      }
    });
  }

  // Empresas de la misión (5 chinas y 1 argentina).
  const companyIds = [
    companies.stepfun,
    companies.dji,
    companies.byd,
    companies.telecom,
    companies.shdata,
    companies.argentina
  ];
  for (const companyId of companyIds) {
    await prisma.missionCompany.upsert({
      where: { missionId_companyId: { missionId: mission.id, companyId } },
      update: {},
      create: { missionId: mission.id, companyId }
    });
  }

  return { missionId: mission.id };
}
