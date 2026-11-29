import { PrismaClient, ActivityType } from '@prisma/client';
import type { SeedCompanies } from './companies';

/**
 * Agenda de la misión (15 días, 3 ciudades).
 * Formato compacto por actividad:
 * [inicio, fin, tipo, titulo, tituloZh, empresa?, lugar?]
 */
type Act = [string, string, ActivityType, string, string, keyof SeedCompanies | null, string?];
type Day = { date: string; city: string; title: string; titleZh: string; acts: Act[] };

const DAYS: Day[] = [
  {
    date: '2026-11-17',
    city: 'Buenos Aires',
    title: 'Salida desde Buenos Aires',
    titleZh: '从布宜诺斯艾利斯出发',
    acts: [
      ['08:00', '10:00', 'traslado', 'Check-in en aeropuerto EZE', '埃塞萨机场值机', null, 'Aeropuerto EZE'],
      ['10:30', '12:30', 'vuelo', 'Vuelo EZE → Shanghái (PVG)', 'EZE → 上海（PVG）航班', null, 'Aeropuerto EZE']
    ]
  },
  {
    date: '2026-11-18',
    city: 'Shanghai',
    title: 'Llegada a Shanghái',
    titleZh: '抵达上海',
    acts: [
      ['14:00', '15:00', 'vuelo', 'Llegada a Shanghái (PVG)', '抵达上海（PVG）', null, 'Aeropuerto PVG'],
      ['15:30', '17:30', 'traslado', 'Traslado al hotel', '前往酒店', null, 'Shanghái'],
      ['19:00', '21:30', 'cena', 'Cena de bienvenida', '欢迎晚宴', null, 'Hotel']
    ]
  },
  {
    date: '2026-11-19',
    city: 'Shanghai',
    title: 'StepFun y reuniones B2B',
    titleZh: '阶跃星辰与B2B会议',
    acts: [
      ['09:30', '11:30', 'visita_empresa', 'Visita a StepFun', '参观阶跃星辰', 'stepfun', 'Shanghái'],
      ['14:00', '16:00', 'reunion_b2b', 'Reunión B2B con StepFun', '与阶跃星辰B2B会议', 'stepfun', 'Shanghái'],
      ['19:00', '21:30', 'cena', 'Cena de trabajo', '工作晚餐', null, 'Shanghái']
    ]
  },
  {
    date: '2026-11-20',
    city: 'Shanghai',
    title: 'Shanghai Data Exchange',
    titleZh: '上海数据交易所',
    acts: [
      ['09:30', '11:30', 'visita_empresa', 'Visita a Shanghai Data Exchange', '参观上海数据交易所', 'shdata', 'Shanghái'],
      ['14:00', '16:00', 'reunion_b2b', 'Reunión B2B sobre activos de datos', '数据资产B2B会议', 'shdata', 'Shanghái'],
      ['19:00', '21:30', 'cena', 'Cena libre', '自由晚餐', null, 'Shanghái']
    ]
  },
  {
    date: '2026-11-21',
    city: 'Shanghai',
    title: 'Feria y actividad cultural',
    titleZh: '展会与文化活动',
    acts: [
      ['09:30', '13:00', 'feria', 'Feria de innovación tecnológica', '科技创新博览会', null, 'Shanghái'],
      ['15:00', '17:00', 'cultural', 'Visita cultural: Museo de Shanghái', '文化参观：上海博物馆', null, 'Shanghái'],
      ['20:00', '23:00', 'libre', 'Tiempo libre', '自由时间', null, 'Shanghái']
    ]
  },
  {
    date: '2026-11-22',
    city: 'Beijing',
    title: 'Traslado a Pekín',
    titleZh: '前往北京',
    acts: [
      ['08:00', '09:30', 'traslado', 'Traslado al aeropuerto', '前往机场', null, 'Shanghái'],
      ['10:00', '11:30', 'vuelo', 'Vuelo Shanghái → Pekín', '上海 → 北京航班', null, 'Aeropuerto'],
      ['14:00', '15:00', 'traslado', 'Traslado al hotel', '前往酒店', null, 'Pekín'],
      ['19:00', '21:30', 'cena', 'Cena de bienvenida en Pekín', '北京欢迎晚宴', null, 'Hotel']
    ]
  },
  {
    date: '2026-11-23',
    city: 'Beijing',
    title: 'BYD Energy',
    titleZh: '比亚迪储能',
    acts: [
      ['09:30', '11:30', 'visita_empresa', 'Visita a BYD Energy', '参观比亚迪储能', 'byd', 'Pekín'],
      ['14:00', '16:00', 'reunion_b2b', 'Reunión B2B sobre baterías y almacenamiento', '电池与储能B2B会议', 'byd', 'Pekín'],
      ['19:00', '21:30', 'cena', 'Cena de trabajo', '工作晚餐', null, 'Pekín']
    ]
  },
  {
    date: '2026-11-24',
    city: 'Beijing',
    title: 'China Telecom y foro',
    titleZh: '中国电信与论坛',
    acts: [
      ['09:30', '11:30', 'visita_empresa', 'Visita a China Telecom', '参观中国电信', 'telecom', 'Pekín'],
      ['14:00', '16:00', 'foro', 'Foro de cooperación AR-CN', '中阿合作论坛', null, 'Pekín'],
      ['19:00', '21:30', 'cena', 'Cena de trabajo', '工作晚餐', null, 'Pekín']
    ]
  },
  {
    date: '2026-11-25',
    city: 'Beijing',
    title: 'Reuniones B2B y cultura',
    titleZh: 'B2B会议与文化',
    acts: [
      ['09:30', '12:00', 'reunion_b2b', 'Reuniones B2B (sesión de seguimiento)', 'B2B会议（跟进场次）', null, 'Pekín'],
      ['15:00', '17:00', 'cultural', 'Visita cultural: Ciudad Prohibida', '文化参观：故宫', null, 'Pekín'],
      ['20:00', '23:00', 'libre', 'Tiempo libre', '自由时间', null, 'Pekín']
    ]
  },
  {
    date: '2026-11-26',
    city: 'Shenzhen',
    title: 'Traslado a Shenzhen',
    titleZh: '前往深圳',
    acts: [
      ['08:00', '09:30', 'traslado', 'Traslado al aeropuerto', '前往机场', null, 'Pekín'],
      ['10:00', '11:30', 'vuelo', 'Vuelo Pekín → Shenzhen', '北京 → 深圳航班', null, 'Aeropuerto'],
      ['14:00', '15:00', 'traslado', 'Traslado al hotel', '前往酒店', null, 'Shenzhen'],
      ['19:00', '21:30', 'cena', 'Cena de bienvenida en Shenzhen', '深圳欢迎晚宴', null, 'Hotel']
    ]
  },
  {
    date: '2026-11-27',
    city: 'Shenzhen',
    title: 'DJI Headquarters',
    titleZh: '大疆总部',
    acts: [
      ['09:30', '11:30', 'visita_empresa', 'Visita a DJI Headquarters', '参观大疆总部', 'dji', 'Shenzhen'],
      ['14:00', '16:00', 'reunion_b2b', 'Reunión B2B con DJI', '与大疆B2B会议', 'dji', 'Shenzhen'],
      ['19:00', '21:30', 'cena', 'Cena de trabajo', '工作晚餐', null, 'Shenzhen']
    ]
  },
  {
    date: '2026-11-28',
    city: 'Shenzhen',
    title: 'Feria y reuniones B2B',
    titleZh: '展会与B2B会议',
    acts: [
      ['09:30', '13:00', 'feria', 'Feria de electrónica y robótica', '电子与机器人博览会', null, 'Shenzhen'],
      ['15:00', '17:00', 'reunion_b2b', 'Reuniones B2B con empresas de Shenzhen', '与深圳企业B2B会议', null, 'Shenzhen'],
      ['20:00', '23:00', 'libre', 'Tiempo libre', '自由时间', null, 'Shenzhen']
    ]
  },
  {
    date: '2026-11-29',
    city: 'Shenzhen',
    title: 'Cultura y tiempo libre',
    titleZh: '文化与自由时间',
    acts: [
      ['09:30', '12:00', 'cultural', 'Visita cultural: distrito de Nanshan', '文化参观：南山区', null, 'Shenzhen'],
      ['14:00', '18:00', 'libre', 'Tiempo libre / compras', '自由时间／购物', null, 'Shenzhen']
    ]
  },
  {
    date: '2026-11-30',
    city: 'Shanghai',
    title: 'Regreso a Shanghái',
    titleZh: '返回上海',
    acts: [
      ['09:00', '10:30', 'traslado', 'Traslado al aeropuerto', '前往机场', null, 'Shenzhen'],
      ['11:00', '13:00', 'vuelo', 'Vuelo Shenzhen → Shanghái', '深圳 → 上海航班', null, 'Aeropuerto'],
      ['15:00', '17:00', 'traslado', 'Traslado al hotel', '前往酒店', null, 'Shanghái'],
      ['19:00', '21:30', 'cena', 'Cena de despedida', '告别晚宴', null, 'Hotel']
    ]
  },
  {
    date: '2026-12-01',
    city: 'Buenos Aires',
    title: 'Regreso a Buenos Aires',
    titleZh: '返回布宜诺斯艾利斯',
    acts: [
      ['08:00', '09:30', 'traslado', 'Traslado al aeropuerto PVG', '前往PVG机场', null, 'Shanghái'],
      ['10:00', '12:00', 'vuelo', 'Vuelo PVG → EZE', 'PVG → EZE 航班', null, 'Aeropuerto PVG'],
      ['14:00', '15:00', 'vuelo', 'Llegada a Buenos Aires (EZE)', '抵达布宜诺斯艾利斯（EZE）', null, 'Aeropuerto EZE']
    ]
  }
];

/** Crea los 15 días de agenda y sus actividades (idempotente). */
export async function seedAgenda(
  prisma: PrismaClient,
  missionId: string,
  companies: SeedCompanies
): Promise<void> {
  for (let i = 0; i < DAYS.length; i++) {
    const d = DAYS[i];
    const day = await prisma.agendaDay.upsert({
      where: { missionId_date: { missionId, date: new Date(d.date + 'T00:00:00Z') } },
      update: {
        city: d.city,
        title: d.title,
        titleZh: d.titleZh,
        sortOrder: i
      },
      create: {
        missionId,
        date: new Date(d.date + 'T00:00:00Z'),
        city: d.city,
        title: d.title,
        titleZh: d.titleZh,
        sortOrder: i
      }
    });

    // Actividades: se recrean para mantener la semilla estable.
    await prisma.agendaActivity.deleteMany({ where: { agendaDayId: day.id } });
    for (const [startTime, endTime, type, title, titleZh, companyKey, location] of d.acts) {
      await prisma.agendaActivity.create({
        data: {
          agendaDayId: day.id,
          startTime,
          endTime,
          title,
          titleZh,
          type,
          companyId: companyKey ? companies[companyKey] : null,
          location: location ?? null,
          locationZh: location ?? null,
          required: type === 'vuelo' || type === 'traslado'
        }
      });
    }
  }
}
