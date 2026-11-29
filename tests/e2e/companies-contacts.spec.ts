import { expect, test } from '@playwright/test';
import { loginAs, seedE2eData, USERS, type E2eData } from './helpers';

let data: E2eData;
test.beforeAll(async () => {
  data = await seedE2eData();
});

test.describe('Empresas y contactos', () => {
  test('el catálogo muestra una empresa y su producto', async ({ page }) => {
    await loginAs(page, USERS.ar, 'participante_ar');
    await page.goto('/companies');

    await expect(page.getByRole('heading', { name: 'Empresas' })).toBeVisible();
    await expect(
      page.getByRole('link', { name: 'E2E StepFun' })
    ).toBeVisible();

    await page.getByRole('link', { name: 'E2E StepFun' }).click();
    await expect(page).toHaveURL(new RegExp(`/companies/${data.companyId}$`));
    await expect(page.getByRole('heading', { name: 'Productos (1)' })).toBeVisible();
    await expect(page.getByText('Step-1 E2E')).toBeVisible();
  });

  test('un participante chino puede registrar una empresa', async ({ page }) => {
    await loginAs(page, USERS.cn, 'participante_cn');
    await page.goto('/companies');

    await expect(
      page.getByRole('heading', { name: 'Registrar mi empresa' })
    ).toBeVisible();
    await page.locator('#c-name').fill('E2E Nueva Empresa SA');
    await page.locator('#c-name-zh').fill('E2E 新企业');
    await page.getByRole('button', { name: 'Guardar' }).click();

    await expect(
      page.getByRole('link', { name: 'E2E Nueva Empresa SA' })
    ).toBeVisible({ timeout: 10000 });
  });

  test('un participante argentino registra una interacción y hace follow-up', async ({ page }) => {
    await loginAs(page, USERS.ar, 'participante_ar');
    await page.goto('/contacts');

    await expect(page.getByRole('heading', { name: 'Contactos' })).toBeVisible();
    await page.getByRole('button', { name: 'Nueva interacción' }).click();
    await page.locator('#i-company').selectOption(data.companyId);
    await page.locator('#i-summary').fill('Reunión E2E sobre modelos fundacionales');
    await page.getByRole('checkbox', { name: 'Requiere follow-up' }).check();
    await page.locator('#i-followup-date').fill('2026-12-05');
    await page.getByRole('button', { name: 'Guardar' }).click();

    await expect(
      page.getByText('Reunión E2E sobre modelos fundacionales').last()
    ).toBeVisible({ timeout: 10000 });
    await expect(page.getByText('Requiere follow-up').first()).toBeVisible();
  });

  test('el catálogo y los contactos respetan el locale chino', async ({ page }) => {
    await loginAs(page, USERS.ar, 'participante_ar', 'zh-CN');
    await page.goto('/companies');

    await expect(page.getByRole('heading', { name: '企业' })).toBeVisible();
    await expect(page.getByText('阶跃星辰 E2E')).toBeVisible();

    await page.goto('/contacts');
    await expect(page.getByRole('heading', { name: '联系人' })).toBeVisible();
    await expect(
      page.locator('main').getByText('会议', { exact: true }).first()
    ).toBeVisible();
  });
});
