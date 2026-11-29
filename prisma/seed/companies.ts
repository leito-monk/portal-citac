import { PrismaClient, Country } from '@prisma/client';
import type { SeedUsers } from './users';

export interface SeedCompanies {
  stepfun: string;
  dji: string;
  byd: string;
  telecom: string;
  shdata: string;
  argentina: string;
}

interface CompanySeed {
  name: string;
  nameZh: string;
  sector: string;
  description: string;
  descriptionZh: string;
  website: string;
  contactEmail: string;
  country?: Country;
  owner: string;
  products: Array<{
    name: string;
    nameZh: string;
    description: string;
    descriptionZh: string;
    category: string;
    priceRange?: string;
  }>;
}

const COMPANIES: Array<{ key: keyof SeedCompanies; data: CompanySeed }> = [
  {
    key: 'stepfun',
    data: {
      name: 'StepFun',
      nameZh: '阶跃星辰',
      sector: 'Inteligencia artificial',
      description:
        'Empresa china de inteligencia artificial generativa. Desarrolla modelos de lenguaje de gran escala y soluciones de IA para empresas.',
      descriptionZh:
        '中国生成式人工智能企业。开发大规模语言模型和企业级AI解决方案。',
      website: 'https://www.stepfun.com',
      contactEmail: 'contact@stepfun.com',
      owner: 'cn1',
      products: [
        {
          name: 'Step-2 Large Language Model',
          nameZh: 'Step-2 大语言模型',
          description: 'Modelo de lenguaje de 1.8B parámetros con razonamiento avanzado y soporte multilingüe.',
          descriptionZh: '1.8B参数大语言模型，具备高级推理和多语言支持。',
          category: 'IA / LLM',
          priceRange: 'API por uso'
        },
        {
          name: 'StepFun Enterprise Suite',
          nameZh: 'StepFun 企业套件',
          description: 'Plataforma de IA empresarial: chatbots, análisis de documentos y automatización de flujos.',
          descriptionZh: '企业AI平台：聊天机器人、文档分析和流程自动化。',
          category: 'Plataforma'
        }
      ]
    }
  },
  {
    key: 'dji',
    data: {
      name: 'DJI',
      nameZh: '大疆创新',
      sector: 'Robótica y drones',
      description:
        'Líder mundial en drones de consumo e industriales, robótica y sistemas de captura de imagen aérea.',
      descriptionZh: '全球消费级和工业级无人机、机器人及航拍影像系统领导者。',
      website: 'https://www.dji.com',
      contactEmail: 'b2b@dji.com',
      owner: 'cn2',
      products: [
        {
          name: 'DJI Matrice 350 RTK',
          nameZh: 'DJI 经纬 M350 RTK',
          description: 'Dron industrial de alto rendimiento para inspección, mapeo y operaciones críticas.',
          descriptionZh: '高性能工业无人机，用于巡检、测绘和关键任务。',
          category: 'Drones industriales',
          priceRange: 'USD 10.000–15.000'
        },
        {
          name: 'DJI Dock 2',
          nameZh: 'DJI 机场 2',
          description: 'Estación de despegue y aterrizaje automático para operaciones de drones sin operador en sitio.',
          descriptionZh: '自动起降机场，支持无人值守无人机作业。',
          category: 'Infraestructura'
        }
      ]
    }
  },
  {
    key: 'byd',
    data: {
      name: 'BYD Energy',
      nameZh: '比亚迪储能',
      sector: 'Energía y baterías',
      description:
        'División de energía de BYD: baterías de litio, sistemas de almacenamiento energético y soluciones solares.',
      descriptionZh: '比亚迪能源部门：锂电池、储能系统和太阳能解决方案。',
      website: 'https://www.byd.com',
      contactEmail: 'energy@byd.com',
      owner: 'cn3',
      products: [
        {
          name: 'BYD Blade Battery',
          nameZh: '比亚迪刀片电池',
          description: 'Batería de fosfato de hierro y litio de alta seguridad y densidad energética.',
          descriptionZh: '高安全性、高能量密度的磷酸铁锂电池。',
          category: 'Baterías',
          priceRange: 'Según proyecto'
        },
        {
          name: 'BYD Energy Storage System (B-Box)',
          nameZh: '比亚迪储能系统（B-Box）',
          description: 'Sistema de almacenamiento energético a escala industrial y comercial.',
          descriptionZh: '工业和商业级储能系统。',
          category: 'Almacenamiento'
        }
      ]
    }
  },
  {
    key: 'telecom',
    data: {
      name: 'China Telecom',
      nameZh: '中国电信',
      sector: 'Telecomunicaciones',
      description:
        'Uno de los mayores operadores de telecomunicaciones de China: redes 5G, cloud computing y servicios de datos.',
      descriptionZh: '中国最大的电信运营商之一：5G网络、云计算和数据服务。',
      website: 'https://www.chinatelecom.com.cn',
      contactEmail: 'intl@chinatelecom.cn',
      owner: 'cn1',
      products: [
        {
          name: '5G Private Network',
          nameZh: '5G 专网',
          description: 'Redes privadas 5G para industria, puertos y logística.',
          descriptionZh: '面向工业、港口和物流的5G专网。',
          category: 'Redes'
        },
        {
          name: 'Tianyi Cloud',
          nameZh: '天翼云',
          description: 'Plataforma de cloud computing con servicios de IA y big data.',
          descriptionZh: '云计算平台，提供AI和大数据服务。',
          category: 'Cloud'
        }
      ]
    }
  },
  {
    key: 'shdata',
    data: {
      name: 'Shanghai Data Exchange',
      nameZh: '上海数据交易所',
      sector: 'Datos y economía digital',
      description:
        'Bolsa de datos de Shanghái: comercio de activos digitales, gobernanza de datos y servicios de certificación.',
      descriptionZh: '上海数据交易所：数字资产交易、数据治理和认证服务。',
      website: 'https://www.shdce.com',
      contactEmail: 'service@shdce.com',
      owner: 'cn2',
      products: [
        {
          name: 'Data Asset Trading',
          nameZh: '数据资产交易',
          description: 'Plataforma de compraventa de activos de datos con certificación de calidad.',
          descriptionZh: '数据资产交易平台，提供质量认证。',
          category: 'Datos'
        },
        {
          name: 'Data Governance Services',
          nameZh: '数据治理服务',
          description: 'Consultoría y herramientas de gobernanza, catalogado y calidad de datos.',
          descriptionZh: '数据治理、目录和质量咨询服务与工具。',
          category: 'Servicios'
        }
      ]
    }
  },
  {
    key: 'argentina',
    data: {
      name: 'NovaRobotics Argentina',
      nameZh: '阿根廷 NovaRobotics',
      sector: 'Robótica industrial',
      description:
        'Empresa argentina de automatización industrial y robots colaborativos para plantas de manufactura.',
      descriptionZh: '阿根廷工业自动化与协作机器人企业，服务于制造工厂。',
      website: 'https://www.novarobotics.com.ar',
      contactEmail: 'contacto@novarobotics.com.ar',
      country: 'AR' as Country,
      owner: 'admin',
      products: [
        {
          name: 'Brazo colaborativo AR-10',
          nameZh: '协作机械臂 AR-10',
          description: 'Robot colaborativo de 10 kg de carga para líneas de producción.',
          descriptionZh: '负载 10 公斤的生产线协作机器人。',
          category: 'Robótica'
        }
      ]
    }
  }
];

/** Crea (o actualiza) las empresas semilla y sus productos. */
export async function seedCompanies(prisma: PrismaClient, users: SeedUsers): Promise<SeedCompanies> {
  const result = {} as SeedCompanies;

  for (const { key, data } of COMPANIES) {
    const owner = users[data.owner as keyof SeedUsers];
    const company = await prisma.company.upsert({
      where: { name: data.name },
      update: {
        nameZh: data.nameZh,
        sector: data.sector,
        description: data.description,
        descriptionZh: data.descriptionZh,
        website: data.website,
        contactEmail: data.contactEmail,
        country: data.country ?? ('CN' as Country)
      },
      create: {
        name: data.name,
        nameZh: data.nameZh,
        sector: data.sector,
        description: data.description,
        descriptionZh: data.descriptionZh,
        website: data.website,
        contactEmail: data.contactEmail,
        country: data.country ?? 'CN',
        createdBy: owner
      }
    });
    result[key] = company.id;

    // Productos: se recrean para mantener la semilla estable.
    await prisma.product.deleteMany({ where: { companyId: company.id } });
    for (const p of data.products) {
      await prisma.product.create({
        data: {
          companyId: company.id,
          name: p.name,
          nameZh: p.nameZh,
          description: p.description,
          descriptionZh: p.descriptionZh,
          category: p.category,
          priceRange: p.priceRange
        }
      });
    }
  }

  return result;
}
