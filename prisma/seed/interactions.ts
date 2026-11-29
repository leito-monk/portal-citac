import { PrismaClient } from '@prisma/client';
import type { SeedUsers } from './users';
import type { SeedCompanies } from './companies';
import type { SeedMission } from './mission';

/** Crea 3 interacciones de contacto (una por participante AR). */
export async function seedInteractions(
  prisma: PrismaClient,
  users: SeedUsers,
  companies: SeedCompanies,
  mission: SeedMission
): Promise<void> {
  const rows = [
    {
      userId: users.ar1,
      companyId: companies.stepfun,
      date: '2026-11-19',
      type: 'reunion' as const,
      summary:
        'Reunión B2B con StepFun: interés en integrar el modelo Step-2 en la plataforma de AgroTech para análisis de cultivos.',
      summaryZh: '与阶跃星辰B2B会议：对将Step-2模型集成到AgroTech平台用于作物分析表现出兴趣。',
      followUpNeeded: true,
      followUpDate: '2026-11-26',
      notes: 'Solicitar propuesta técnica y precios de API.'
    },
    {
      userId: users.ar2,
      companyId: companies.dji,
      date: '2026-11-28',
      type: 'feria' as const,
      summary:
        'Contacto en la feria de Shenzhen con DJI: posibilidad de distribuir Matrice 350 RTK para inspección de infraestructura.',
      summaryZh: '在深圳展会与大疆接洽：探讨Matrice 350 RTK用于基础设施巡检的分销可能。',
      followUpNeeded: false,
      followUpDate: null,
      notes: null
    },
    {
      userId: users.ar3,
      companyId: companies.byd,
      date: '2026-11-23',
      type: 'email' as const,
      summary:
        'Intercambio de correos con BYD Energy sobre sistemas de almacenamiento para plantas solares en Argentina.',
      summaryZh: '与比亚迪储能邮件沟通阿根廷太阳能电站储能系统事宜。',
      followUpNeeded: true,
      followUpDate: '2026-12-05',
      notes: 'Enviar especificaciones técnicas de la planta piloto.'
    }
  ];

  for (const r of rows) {
    const existing = await prisma.contactInteraction.findFirst({
      where: { userId: r.userId, companyId: r.companyId, date: new Date(r.date + 'T00:00:00Z') }
    });
    const data = {
      type: r.type,
      summary: r.summary,
      summaryZh: r.summaryZh,
      followUpNeeded: r.followUpNeeded,
      followUpDate: r.followUpDate ? new Date(r.followUpDate + 'T00:00:00Z') : null,
      notes: r.notes,
      missionId: mission.missionId
    };
    if (existing) {
      await prisma.contactInteraction.update({ where: { id: existing.id }, data });
    } else {
      await prisma.contactInteraction.create({
        data: {
          userId: r.userId,
          companyId: r.companyId,
          date: new Date(r.date + 'T00:00:00Z'),
          ...data
        }
      });
    }
  }
}
