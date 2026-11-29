import { expect, test } from '@playwright/test';
import { loginAs, seedE2eData, USERS, type E2eData } from './helpers';

let data: E2eData;
test.beforeAll(async () => {
  data = await seedE2eData();
});

test.describe('Misiones y agenda', () => {
  test('el participante ve la misión publicada y su estado confirmado', async ({ page }) => {
    await loginAs(page, USERS.ar, 'participante_ar');
    await page.goto('/missions');

    await expect(page.getByRole('heading', { name: 'Misiones' })).toBeVisible();
    const missionLink = page.getByRole('link', { name: 'Misión E2E China 2026' });
    await expect(missionLink).toBeVisible();
    await expect(page.getByText('Confirmado')).toBeVisible();

    await missionLink.click();
    await expect(page).toHaveURL(new RegExp(`/missions/${data.missionId}$`));
    await expect(page.getByText('Tu estado')).toBeVisible();
  });

  test('la agenda es una línea de tiempo con hora local de China', async ({ page }) => {
    await loginAs(page, USERS.ar, 'participante_ar');
    await page.goto(`/missions/${data.missionId}/agenda`);

    await expect(page.getByRole('heading', { name: 'Agenda' })).toBeVisible();
    await expect(
      page.getByText('Hora local de China (UTC+8)', { exact: true })
    ).toBeVisible();
    await expect(page.locator('ol.border-l-2')).toBeVisible();
    await expect(page.getByText('Visita a StepFun')).toBeVisible();
    await expect(page.getByText('Reunión B2B').first()).toBeVisible();
  });

  test('la agenda usa textos en chino con locale zh-CN', async ({ page }) => {
    await loginAs(page, USERS.ar, 'participante_ar', 'zh-CN');
    await page.goto(`/missions/${data.missionId}/agenda`);

    await expect(page.getByRole('heading', { name: '日程' })).toBeVisible();
    await expect(page.getByText('中国当地时间 (UTC+8)', { exact: true })).toBeVisible();
    await expect(page.getByText('参访阶跃星辰')).toBeVisible();
  });

  test('el administrador puede crear una misión', async ({ page }) => {
    await loginAs(page, USERS.admin, 'admin');
    await page.goto('/missions');
    await expect(page.getByRole('heading', { name: 'Nueva misión' })).toBeVisible();
  });
});
