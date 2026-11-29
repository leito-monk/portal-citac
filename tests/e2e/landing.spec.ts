import { expect, test } from '@playwright/test';

test.describe('Landing pública', () => {
  test('muestra hero, propuesta de valor y CTA de ingreso', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toContainText(
      'Conectá tu empresa con la innovación china'
    );
    await expect(
      page.getByRole('link', { name: 'Ingresar al portal' }).first()
    ).toBeVisible();
    await expect(page.getByText('Agenda de misión')).toBeVisible();
    await expect(page.getByText('Contactos y follow-up')).toBeVisible();
  });

  test('el toggle de idioma cambia entre español y chino', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Idioma' }).click();
    await expect(page.getByRole('heading', { level: 1 })).toContainText(
      '让您的企业对接中国创新'
    );
    await expect(page.getByRole('button', { name: '语言' })).toBeVisible();

    await page.getByRole('button', { name: '语言' }).click();
    await expect(page.getByRole('heading', { level: 1 })).toContainText(
      'Conectá tu empresa con la innovación china'
    );
  });

  test('la navegación pública ofrece acceso a login', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('link', { name: 'Ya tengo cuenta' })).toBeVisible();
  });
});
