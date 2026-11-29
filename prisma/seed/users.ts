import { PrismaClient, Role, OrgType, Country } from '@prisma/client';

export interface SeedUsers {
  admin: string;
  ar1: string;
  ar2: string;
  ar3: string;
  cn1: string;
  cn2: string;
  cn3: string;
}

/** Crea (o actualiza) los 7 usuarios de la semilla. */
export async function seedUsers(prisma: PrismaClient): Promise<SeedUsers> {
  const upsert = (
    email: string,
    data: {
      name: string;
      role: Role;
      orgName?: string;
      orgType?: OrgType;
      country?: Country;
    }
  ) =>
    prisma.user.upsert({
      where: { email },
      update: { name: data.name, role: data.role, orgName: data.orgName, orgType: data.orgType, country: data.country },
      create: { email, ...data }
    });

  const admin = await upsert('admin@citac.org', {
    name: 'Ana Torres',
    role: 'admin',
    orgName: 'CITAC',
    orgType: 'organismo',
    country: 'AR'
  });
  const ar1 = await upsert('maria.gomez@empresaar.com', {
    name: 'María Gómez',
    role: 'participante_ar',
    orgName: 'AgroTech Argentina',
    orgType: 'empresa',
    country: 'AR'
  });
  const ar2 = await upsert('juan.perez@empresaar.com', {
    name: 'Juan Pérez',
    role: 'participante_ar',
    orgName: 'BioFarma SA',
    orgType: 'empresa',
    country: 'AR'
  });
  const ar3 = await upsert('lucia.fernandez@empresaar.com', {
    name: 'Lucía Fernández',
    role: 'participante_ar',
    orgName: 'Energía Solar AR',
    orgType: 'empresa',
    country: 'AR'
  });
  const cn1 = await upsert('li.wang@stepfun.cn', {
    name: 'Li Wang',
    role: 'participante_cn',
    orgName: 'StepFun',
    orgType: 'empresa',
    country: 'CN'
  });
  const cn2 = await upsert('mei.chen@dji.cn', {
    name: 'Mei Chen',
    role: 'participante_cn',
    orgName: 'DJI',
    orgType: 'empresa',
    country: 'CN'
  });
  const cn3 = await upsert('wei.zhang@bydenergy.cn', {
    name: 'Wei Zhang',
    role: 'participante_cn',
    orgName: 'BYD Energy',
    orgType: 'empresa',
    country: 'CN'
  });

  return { admin: admin.id, ar1: ar1.id, ar2: ar2.id, ar3: ar3.id, cn1: cn1.id, cn2: cn2.id, cn3: cn3.id };
}
