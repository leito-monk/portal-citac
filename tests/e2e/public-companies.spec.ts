import { expect, test } from '@playwright/test';
import { prisma, seedE2eData, USERS } from './helpers';

const AR_IN_MISSION = 'E2E Empresa Argentina';
const AR_NO_MISSION = 'E2E Argentina Sin Misión';
const CN_IN_B2B = 'E2E Empresa China B2B';
const CN_NO_B2B = 'E2E China Sin B2B';

const NAMES = [AR_IN_MISSION, AR_NO_MISSION, CN_IN_B2B, CN_NO_B2B];

test.beforeAll(async () => {
  await seedE2eData();
  const [admin, ar, cn, mission] = await Promise.all([
    prisma.user.findUniqueOrThrow({ where: { email: USERS.admin } }),
    prisma.user.findUniqueOrThrow({ where: { email: USERS.ar } }),
    prisma.user.findUniqueOrThrow({ where: { email: USERS.cn } }),
    prisma.mission.findUniqueOrThrow({ where: { name: 'Misión E2E China 2026' } })
  ]);

  await prisma.company.deleteMany({ where: { name: { in: NAMES } } });

  const [arCompany, cnCompany, cnOrphan] = await Promise.all([
    prisma.company.create({
      data: {
        name: AR_IN_MISSION,
        nameZh: '阿根廷企业 E2E',
        country: 'AR',
        sector: 'Automatización',
        description: 'Fábrica de sensores industriales.',
        descriptionZh: '工业传感器制造商。',
        createdBy: admin.id
      }
    }),
    prisma.company.create({
      data: {
        name: CN_IN_B2B,
        nameZh: '阶跃星辰 B2B E2E',
        country: 'CN',
        sector: 'Inteligencia Artificial',
        description: 'Modelos fundacionales.',
        descriptionZh: '基础大模型。',
        createdBy: cn.id
      }
    }),
    prisma.company.create({
      data: { name: CN_NO_B2B, country: 'CN', createdBy: cn.id }
    })
  ]);

  await prisma.company.create({
    data: { name: AR_NO_MISSION, country: 'AR', createdBy: admin.id }
  });

  await prisma.missionCompany.create({
    data: { missionId: mission.id, companyId: arCompany.id }
  });
  await prisma.contactInteraction.create({
    data: {
      userId: ar.id,
      companyId: cnCompany.id,
      missionId: mission.id,
      date: new Date('2026-11-17T00:00:00Z'),
      type: 'reunion',
      summary: 'Reunión B2B E2E',
      summaryZh: 'B2B 会议 E2E'
    }
  });

  // Empresa de control: tiene misión pero ninguna interacción B2B.
  await prisma.missionCompany.create({
    data: { missionId: mission.id, companyId: cnOrphan.id }
  });
});

test.describe('Directorio público de empresas', () => {
  test('la ruta /empresas es pública y separa AR en misiones de CN en B2B', async ({ page }) => {
    await page.goto('/empresas');

    await expect(page.getByRole('heading', { level: 1, name: 'Empresas participantes' })).toBeVisible();
    const ar = page.getByRole('region', { name: 'Empresas argentinas en misiones' });
    const cn = page.getByRole('region', { name: 'Empresas chinas en B2B' });

    await expect(ar.getByText(AR_IN_MISSION)).toBeVisible();
    await expect(ar.getByText('Automatización', { exact: true })).toBeVisible();
    await expect(ar.getByText('Misión E2E China 2026')).toBeVisible();

    const cnCard = cn
      .getByRole('heading', { name: CN_IN_B2B })
      .locator('xpath=ancestor::div[contains(@class, "rounded-lg")][1]');
    await expect(cnCard.getByText('1 interacción B2B')).toBeVisible();

    await expect(page.getByText(AR_NO_MISSION)).toHaveCount(0);
    await expect(page.getByText(CN_NO_B2B)).toHaveCount(0);
  });

  test('la landing enlaza al directorio público', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('link', { name: 'Ver empresas participantes' }).click();
    await expect(page).toHaveURL(/\/empresas$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Empresas participantes' })).toBeVisible();
  });

  test('el directorio público respeta el idioma chino', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Idioma' }).click();
    await page.goto('/empresas');

    await expect(page.getByRole('heading', { level: 1, name: '参与企业' })).toBeVisible();
    await expect(
      page.getByRole('region', { name: '参加考察团的阿根廷企业' }).getByText('阿根廷企业 E2E')
    ).toBeVisible();
    await expect(
      page.getByRole('region', { name: '参与 B2B 的中国企业' }).getByText('阶跃星辰 B2B E2E')
    ).toBeVisible();
  });
});
