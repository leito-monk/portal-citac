import { PrismaClient } from '@prisma/client';
import type { SeedUsers } from './users';
import type { SeedMission } from './mission';

/** Crea directivas (3), anuncios (2) y reuniones (2) de la semilla. */
export async function seedContent(
  prisma: PrismaClient,
  users: SeedUsers,
  mission: SeedMission
): Promise<void> {
  // ─── Directivas (una por categoría: cultural, comercial, legal) ───────────
  const directives = [
    {
      title: 'Convivencia cultural en China',
      titleZh: '中国文化相处指南',
      category: 'cultural' as const,
      contentMd:
        '## Saludos y trato\n- El apretón de manos es estándar en negocios; observe siempre la jerarquía.\n- Presente siempre su tarjeta de presentación con ambas manos.\n\n## Mesa y banquetes\n- El anfitrión no empieza a comer hasta que todos están servidos.\n- No deje el palillo clavado en el arroz (asociado a rituales funerarios).\n- El té se sirve a los invitados de mayor rango primero.\n\n## Regalos\n- Evite relojes (significa "despedirse") y objetos punzantes.\n- El rojo es color de fortuna; el blanco se asocia al luto.',
      contentMdZh:
        '## 问候与交往\n- 商务场合以握手为标准；注意观察职位高低。\n- 名片务必双手递出。\n\n## 餐桌与宴请\n- 主人未动筷前，宾客不宜先吃。\n- 筷子不要插在米饭中（与丧葬习俗相关）。\n- 先为职位最高的客人斟茶。\n\n## 礼物\n- 避免送钟表（寓意"送终"）和尖锐物品。\n- 红色代表吉祥；白色与丧事相关。'
    },
    {
      title: 'Negociación comercial y contratos',
      titleZh: '商务谈判与合同指南',
      category: 'comercial' as const,
      contentMd:
        '## Estilo de negociación\n- La relación (guanxi) precede al contrato: invierta tiempo en conocer a su interlocutor.\n- Las decisiones suelen tomarse en comités; espere varios ciclos de reunión.\n- La "cara" (mianzi) es clave: nunca presione públicamente.\n\n## Contratos y pago\n- Exija cláusulas de arbitraje internacional (CIETAC o SIAC).\n- Prefiera pago por transferencia bancaria (T/T) con carta de crédito para importaciones grandes.\n- Verifique licencias de importación y cuotas arancelarias antes de firmar.',
      contentMdZh:
        '## 谈判风格\n- 关系（guanxi）先于合同：花时间了解对方。\n- 决策通常由委员会做出；需经历多轮会议。\n- "面子"（mianzi）至关重要：切勿当众施压。\n\n## 合同与付款\n- 务必约定国际仲裁条款（CIETAC 或 SIAC）。\n- 大额进口建议电汇（T/T）加信用证。\n- 签约前核实进口许可证与关税。'
    },
    {
      title: 'Marco legal para operaciones en China',
      titleZh: '中国业务法律框架',
      category: 'legal' as const,
      contentMd:
        '## Protección de datos\n- La Ley de Protección de Datos Personales (PIPL) y la Ley de Ciberseguridad aplican a cualquier empresa que trate datos de ciudadanos chinos.\n- La transferencia de datos al exterior requiere evaluación de seguridad.\n\n## Propiedad intelectual\n- Registre marcas y patentes en China antes de lanzar productos (sistema first-to-file).\n- Use cláusulas de confidencialidad con socios locales.\n\n## Inversión extranjera\n- Verifique la Lista Negativa de Acceso a Inversión Extranjera para su sector.\n- Las joint ventures pueden requerir socio local en ciertos sectores.',
      contentMdZh:
        '## 数据保护\n- 《个人信息保护法》(PIPL) 与《网络安全法》适用于处理中国公民数据的任何企业。\n- 数据出境需进行安全评估。\n\n## 知识产权\n- 产品上市前须在中国注册商标和专利（先申请原则）。\n- 与本地合作伙伴签署保密条款。\n\n## 外商投资\n- 核对本行业是否列入《外商投资准入负面清单》。\n- 部分行业合资需本地伙伴。'
    }
  ];

  for (const d of directives) {
    const existing = await prisma.directive.findFirst({ where: { title: d.title } });
    if (existing) {
      await prisma.directive.update({
        where: { id: existing.id },
        data: {
          titleZh: d.titleZh,
          category: d.category,
          contentMd: d.contentMd,
          contentMdZh: d.contentMdZh,
          published: true,
          publishedAt: new Date('2026-10-15T12:00:00Z')
        }
      });
    } else {
      await prisma.directive.create({
        data: {
          title: d.title,
          titleZh: d.titleZh,
          category: d.category,
          contentMd: d.contentMd,
          contentMdZh: d.contentMdZh,
          published: true,
          publishedAt: new Date('2026-10-15T12:00:00Z'),
          createdBy: users.admin
        }
      });
    }
  }

  // ─── Anuncios (2) ─────────────────────────────────────────────────────────
  const announcements = [
    {
      title: 'La misión está confirmada',
      titleZh: '考察团已确认',
      content:
        'La Misión Tecnológica a China 2026 está confirmada del 17 de noviembre al 1 de diciembre. Revisen la agenda diaria y las directivas culturales antes de viajar.',
      contentZh:
        '2026年中国科技考察团已确认，时间为11月17日至12月1日。请出发前查看每日行程和文化指南。'
    },
    {
      title: 'Documentación de viaje',
      titleZh: '旅行文件',
      content:
        'Carguen sus pasaportes y visas en el portal antes del 5 de noviembre. El seguro de viaje es obligatorio para todos los participantes.',
      contentZh:
        '请在11月5日前在门户上传护照和签证。所有参与者必须购买旅行保险。'
    }
  ];

  for (const a of announcements) {
    const existing = await prisma.announcement.findFirst({ where: { title: a.title } });
    if (existing) {
      await prisma.announcement.update({
        where: { id: existing.id },
        data: { titleZh: a.titleZh, content: a.content, contentZh: a.contentZh, missionId: mission.missionId }
      });
    } else {
      await prisma.announcement.create({
        data: {
          title: a.title,
          titleZh: a.titleZh,
          content: a.content,
          contentZh: a.contentZh,
          missionId: mission.missionId,
          createdBy: users.admin
        }
      });
    }
  }

  // ─── Reuniones (2: 1 programada, 1 completada con grabación) ─────────────
  // 1) Programada: preparación con StepFun.
  const m1 = await prisma.videoMeeting.upsert({
    where: { jitsiRoom: 'citac-stepfun-prep' },
    update: {
      title: 'Reunión de preparación con StepFun',
      titleZh: '与阶跃星辰的预备会议',
      description: 'Preparación de la agenda B2B con StepFun antes de la misión.',
      descriptionZh: '出发前与阶跃星辰准备B2B议程。',
      scheduledStart: new Date('2026-11-10T01:00:00Z'),
      scheduledEnd: new Date('2026-11-10T02:00:00Z'),
      status: 'scheduled',
      missionId: mission.missionId
    },
    create: {
      title: 'Reunión de preparación con StepFun',
      titleZh: '与阶跃星辰的预备会议',
      description: 'Preparación de la agenda B2B con StepFun antes de la misión.',
      descriptionZh: '出发前与阶跃星辰准备B2B议程。',
      scheduledStart: new Date('2026-11-10T01:00:00Z'),
      scheduledEnd: new Date('2026-11-10T02:00:00Z'),
      jitsiRoom: 'citac-stepfun-prep',
      status: 'scheduled',
      missionId: mission.missionId,
      createdBy: users.admin
    }
  });
  for (const [userId, role] of [
    [users.admin, 'host'],
    [users.ar1, 'attendee'],
    [users.cn1, 'presenter']
  ] as Array<[string, 'host' | 'presenter' | 'attendee']>) {
    await prisma.videoMeetingParticipant.upsert({
      where: { meetingId_userId: { meetingId: m1.id, userId } },
      update: { role },
      create: { meetingId: m1.id, userId, role }
    });
  }

  // 2) Completada con grabación: kickoff de la misión.
  const m2 = await prisma.videoMeeting.upsert({
    where: { jitsiRoom: 'citac-kickoff' },
    update: {
      title: 'Kickoff de la misión',
      titleZh: '考察团启动会议',
      description: 'Presentación de la misión, participantes y logística.',
      descriptionZh: '介绍考察团、参与者和后勤安排。',
      scheduledStart: new Date('2026-10-20T01:00:00Z'),
      scheduledEnd: new Date('2026-10-20T02:30:00Z'),
      status: 'completed',
      recordingUrl: 'https://storage.citac.org/recordings/kickoff-2026-10-20.mp4',
      missionId: mission.missionId
    },
    create: {
      title: 'Kickoff de la misión',
      titleZh: '考察团启动会议',
      description: 'Presentación de la misión, participantes y logística.',
      descriptionZh: '介绍考察团、参与者和后勤安排。',
      scheduledStart: new Date('2026-10-20T01:00:00Z'),
      scheduledEnd: new Date('2026-10-20T02:30:00Z'),
      jitsiRoom: 'citac-kickoff',
      status: 'completed',
      recordingUrl: 'https://storage.citac.org/recordings/kickoff-2026-10-20.mp4',
      missionId: mission.missionId,
      createdBy: users.admin
    }
  });
  for (const [userId, role] of [
    [users.admin, 'host'],
    [users.ar1, 'attendee'],
    [users.ar2, 'attendee'],
    [users.ar3, 'attendee'],
    [users.cn1, 'attendee'],
    [users.cn2, 'attendee'],
    [users.cn3, 'attendee']
  ] as Array<[string, 'host' | 'presenter' | 'attendee']>) {
    await prisma.videoMeetingParticipant.upsert({
      where: { meetingId_userId: { meetingId: m2.id, userId } },
      update: { role, joinedAt: new Date('2026-10-20T01:02:00Z'), leftAt: new Date('2026-10-20T02:25:00Z'), muted: false },
      create: {
        meetingId: m2.id,
        userId,
        role,
        joinedAt: new Date('2026-10-20T01:02:00Z'),
        leftAt: new Date('2026-10-20T02:25:00Z'),
        muted: false
      }
    });
  }
}
