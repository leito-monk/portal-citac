import { expect, test } from '@playwright/test';
import { loginAs, prisma, seedE2eData, USERS } from './helpers';

const MISSION_NAME = 'Misión E2E Edición';
const ANNOUNCEMENT_TITLE = 'Anuncio E2E Edición';

test.beforeAll(async () => {
  await seedE2eData();
  const admin = await prisma.user.findUniqueOrThrow({ where: { email: USERS.admin } });

  await prisma.announcement.deleteMany({
    where: { title: { in: [ANNOUNCEMENT_TITLE, 'Anuncio E2E Editado'] } }
  });
  await prisma.mission.deleteMany({
    where: { name: { in: [MISSION_NAME, 'Misión E2E Editada'] } }
  });
  await prisma.mission.create({
    data: {
      name: MISSION_NAME,
      status: 'draft',
      startDate: new Date('2026-11-17T00:00:00Z'),
      endDate: new Date('2026-12-01T00:00:00Z'),
      cities: ['Shanghai'],
      createdBy: admin.id
    }
  });
  await prisma.announcement.create({
    data: {
      title: ANNOUNCEMENT_TITLE,
      content: 'Contenido inicial E2E',
      createdBy: admin.id
    }
  });
});

test.describe('Edición desde la interfaz', () => {
  test('el administrador edita una misión y los cambios persisten', async ({ page }) => {
    const mission = await prisma.mission.findUniqueOrThrow({ where: { name: MISSION_NAME } });
    await loginAs(page, USERS.admin, 'admin');
    await page.goto(`/missions/${mission.id}`);

    await page.getByRole('button', { name: 'Editar misión' }).click();
    const form = page.locator('form').filter({ hasText: 'Editar misión' });
    await expect(form).toBeVisible();
    await expect(form.locator('input[id$="-name"]')).toHaveValue(MISSION_NAME);

    await form.locator('input[id$="-name"]').fill('Misión E2E Editada');
    await form.locator('input[id$="-cities"]').fill('Beijing');
    await form.getByRole('button', { name: 'Guardar' }).click();

    await expect(page.getByRole('heading', { name: 'Misión E2E Editada' })).toBeVisible();
    await page.reload();
    await expect(page.getByRole('heading', { name: 'Misión E2E Editada' })).toBeVisible();
    await page.getByRole('button', { name: 'Editar misión' }).click();
    await expect(
      page.locator('form').filter({ hasText: 'Editar misión' }).locator('input[id$="-cities"]')
    ).toHaveValue('Beijing');
  });

  test('el administrador edita un anuncio y los cambios persisten', async ({ page }) => {
    await loginAs(page, USERS.admin, 'admin');
    await page.goto('/announcements');

    const card = page
      .getByRole('heading', { name: ANNOUNCEMENT_TITLE })
      .locator('xpath=ancestor::div[contains(@class, "rounded-lg")][1]');
    await card.getByRole('button', { name: 'Editar' }).click();

    const form = card.locator('form');
    await expect(form).toBeVisible();
    await expect(form.locator('input[id$="-title"]')).toHaveValue(ANNOUNCEMENT_TITLE);
    await form.locator('input[id$="-title"]').fill('Anuncio E2E Editado');
    await form.locator('textarea[id$="-content"]').first().fill('Contenido editado E2E');
    await form.getByRole('button', { name: 'Guardar' }).click();

    await expect(page.getByRole('heading', { name: 'Anuncio E2E Editado' })).toBeVisible();
    await expect(page.getByText('Contenido editado E2E')).toBeVisible();
    await page.reload();
    await expect(page.getByRole('heading', { name: 'Anuncio E2E Editado' })).toBeVisible();
    await expect(page.getByText('Contenido editado E2E')).toBeVisible();
  });
});
