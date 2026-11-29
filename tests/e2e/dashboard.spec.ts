import { expect, test } from '@playwright/test';
import { loginAs, seedE2eData, USERS } from './helpers';

test.beforeAll(seedE2eData);

test.describe('Panel según rol', () => {
  test('participante AR ve misión, acciones rápidas y su rol', async ({ page }) => {
    await loginAs(page, USERS.ar, 'participante_ar');
    await page.goto('/dashboard');

    await expect(page.getByRole('heading', { name: /Hola, Ana AR/ })).toBeVisible();
    await expect(page.getByText('Próxima misión')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Registrar interacción' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Abrir chat' })).toBeVisible();
    await expect(
      page.getByRole('link', { name: 'Misión E2E China 2026' })
    ).toBeVisible();
  });

  test('admin ve enlace de administración y métricas', async ({ page }) => {
    await loginAs(page, USERS.admin, 'admin');
    await page.goto('/dashboard');
    await expect(page.getByRole('link', { name: 'Administración' })).toBeVisible();

    await page.goto('/admin');
    await expect(page.getByRole('heading', { name: 'Administración' })).toBeVisible();
    await expect(page.getByText('Métricas')).toBeVisible();
  });

  test('viewer no ve el enlace de administración y es redirigido si la visita', async ({ page }) => {
    await loginAs(page, USERS.viewer, 'viewer');
    await page.goto('/dashboard');
    await expect(page.getByRole('link', { name: 'Administración' })).toHaveCount(0);

    await page.goto('/admin');
    await expect(page).toHaveURL(/\/dashboard$/);
  });

  test('el panel muestra contenido en chino cuando el locale es zh-CN', async ({ page }) => {
    await loginAs(page, USERS.ar, 'participante_ar', 'zh-CN');
    await page.goto('/dashboard');
    await expect(page.getByRole('heading', { name: /您好/ })).toBeVisible();
    await expect(page.getByText('最近的考察团')).toBeVisible();
    await expect(page.getByRole('link', { name: '记录互动' })).toBeVisible();
  });
});
