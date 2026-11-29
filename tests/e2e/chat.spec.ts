import { expect, test, type Page } from '@playwright/test';
import { loginAs, seedE2eData, USERS } from './helpers';

test.beforeAll(seedE2eData);

/** Abre el canal general de la misión E2E (hay otros canales "general" semilla). */
async function openE2eGeneral(page: Page, isMobile: boolean, locale = 'es') {
  if (isMobile) {
    const label =
      locale === 'zh-CN'
        ? '2026 中国考察团 E2E / 通用'
        : 'Misión E2E China 2026 / general';
    await page.getByRole('combobox', { name: /Elegir canal|选择频道/ }).selectOption({ label });
    return;
  }
  const mission = page
    .locator('div.py-2')
    .filter({ hasText: /Misión E2E China 2026|2026 中国考察团 E2E/ });
  await mission.getByRole('button', { name: /^(general|通用)$/ }).click();
}

test.describe('Chat de la misión', () => {
  test('el participante ve el canal general y los mensajes semilla', async ({ isMobile, page }) => {
    await loginAs(page, USERS.ar, 'participante_ar');
    await page.goto('/chat');

    await expect(page.getByRole('heading', { name: 'Chat', level: 1 })).toBeVisible();
    await openE2eGeneral(page, isMobile);

    await expect(
      page.getByText('Bienvenidos al canal general E2E')
    ).toBeVisible({ timeout: 10000 });
    await expect(page.getByText('Listo para la misión 🇦🇷')).toBeVisible();
  });

  test('el participante envía un mensaje y permanece en el historial', async ({ isMobile, page }) => {
    await loginAs(page, USERS.ar, 'participante_ar');
    await page.goto('/chat');
    await openE2eGeneral(page, isMobile);

    const textarea = page.getByRole('textbox', { name: 'Escribí un mensaje…' });
    await textarea.fill('Mensaje E2E desde la UI');
    await page.getByRole('button', { name: 'Enviar', exact: true }).click();

    await expect(page.getByText('Mensaje E2E desde la UI')).toBeVisible({
      timeout: 10000
    });
    await expect(textarea).toHaveValue('');
  });

  test('el admin puede crear un canal y verlo en la lista', async ({ isMobile, page }) => {
    test.skip(isMobile, 'El panel de creación se oculta en móvil');
    await loginAs(page, USERS.admin, 'admin');
    await page.goto('/chat');

    await page.getByRole('button', { name: 'Nuevo canal' }).click();
    await page.getByRole('combobox', { name: 'Misión' }).click();
    await page.getByRole('option', { name: 'Misión E2E China 2026' }).click();
    await page
      .getByRole('textbox', { name: 'Nombre del canal' })
      .fill('canal-e2e-ui');
    await page.getByRole('button', { name: 'Crear canal' }).click();

    await expect(
      page.getByRole('button', { name: 'canal-e2e-ui', exact: true })
    ).toBeVisible({ timeout: 10000 });
  });

  test('la creación de canales no se ofrece en móvil', async ({ page }) => {
    await loginAs(page, USERS.ar, 'participante_ar');
    await page.goto('/chat');
    await expect(page.getByRole('button', { name: 'Nuevo canal' })).toHaveCount(0);
  });

  test('la interfaz del chat cambia al chino', async ({ isMobile, page }) => {
    await loginAs(page, USERS.ar, 'participante_ar', 'zh-CN');
    await page.goto('/chat');

    await expect(page.getByRole('heading', { name: '聊天', level: 1 })).toBeVisible();
    await expect(page.getByText('考察团频道。')).toBeVisible();
    if (isMobile) {
      await expect(page.getByRole('combobox', { name: '选择频道' })).toBeVisible();
    } else {
      await expect(page.getByRole('button', { name: '通用', exact: true })).toBeVisible();
    }
    await expect(page.getByRole('textbox', { name: '输入消息…' })).toHaveCount(0);
  });
});
