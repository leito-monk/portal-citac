import { expect, test } from '@playwright/test';
import { loginAs, prisma } from './helpers';

const EMAIL = 'e2e-profile@citac.test';

test.describe('Mi perfil', () => {
  test('cada usuario edita sus datos y los cambios persisten', async ({ page }) => {
    // Idempotente: el bypass upserta el usuario pero no resetea sus datos.
    await prisma.user.upsert({
      where: { email: EMAIL },
      update: { name: 'Perfil Inicial', orgName: null, orgType: null, country: 'AR' },
      create: { email: EMAIL, name: 'Perfil Inicial', role: 'viewer', country: 'AR' }
    });
    await loginAs(page, EMAIL, 'viewer');
    await page.goto('/profile');

    await expect(page.getByText('Mi perfil', { exact: true })).toBeVisible();
    await expect(page.locator('#name')).toHaveValue('Perfil Inicial');

    await page.locator('#name').fill('Perfil Editado');
    await page.locator('#orgName').fill('Organización Editada');
    await page.getByRole('button', { name: 'Guardar cambios' }).click();

    await expect(page.getByText('Datos guardados.')).toBeVisible();
    await page.reload();
    await expect(page.locator('#name')).toHaveValue('Perfil Editado');
    await expect(page.locator('#orgName')).toHaveValue('Organización Editada');
  });

  test('el menú del avatar lleva a Mi perfil', async ({ page }) => {
    await loginAs(page, EMAIL, 'viewer');
    await page.goto('/dashboard');

    await page.getByRole('button', { name: 'Mi perfil' }).click();
    await expect(page.getByRole('menuitem', { name: 'Mi perfil' })).toHaveAttribute(
      'href',
      '/profile'
    );
  });
});
