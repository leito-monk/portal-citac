import { expect, test } from '@playwright/test';
import { loginAs, USERS } from './helpers';

test.describe('Login y onboarding', () => {
  test('una ruta protegida redirige a /login con parámetro from', async ({ page }) => {
    await page.goto('/dashboard');
    await expect(page).toHaveURL(/\/login\?from=%2Fdashboard/);
    await expect(page.getByText('Ingresá a tu cuenta', { exact: true })).toBeVisible();
  });

  test('el login solo ofrece Google (sin contraseñas)', async ({ page }) => {
    await page.goto('/login');
    await expect(page.getByRole('button', { name: 'Continuar con Google' })).toBeVisible();
    await expect(page.locator('input[type="password"]')).toHaveCount(0);
    await expect(page.getByText('Usá tu cuenta de Google. No usamos contraseñas.')).toBeVisible();
  });

  test('sin Google se puede entrar con el acceso local por roles', async ({ page }) => {
    await page.goto('/login?from=%2Fdashboard');

    await expect(page.getByText('Acceso local (sin Google)')).toBeVisible();
    await page.getByRole('button', { name: 'Entrar como administrador' }).click();

    await expect(page).toHaveURL(/\/dashboard/);
    await expect(page.getByRole('link', { name: 'Administración' })).toBeVisible();
  });

  test('el onboarding completa el perfil y vuelve al panel', async ({ page }) => {
    await loginAs(page, USERS.viewer, 'viewer');
    await page.goto('/onboarding');
    await expect(page.getByText('Completá tu perfil', { exact: true })).toBeVisible();

    await page.locator('#name').fill('Viewer E2E');
    await page.locator('#orgName').fill('Organización E2E');
    await page.getByRole('button', { name: 'Completar perfil' }).click();

    await expect(page).toHaveURL(/\/dashboard/);
    await expect(page.getByRole('heading', { name: /Hola,/ })).toBeVisible();
  });

  test('la interfaz de login también está disponible en chino', async ({ page }) => {
    await page.goto('/login');
    await page.getByRole('button', { name: 'Idioma' }).click();
    await expect(page.getByText('登录您的账号', { exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: '使用 Google 继续' })).toBeVisible();
  });
});
