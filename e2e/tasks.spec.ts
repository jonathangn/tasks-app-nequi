import { expect, test, type Page } from '@playwright/test';

// Capturas manuales: `SCREENSHOTS=1 npm run e2e` >> docs/screenshots/<fecha_hora>/.
const SHOTS = !!process.env['SCREENSHOTS'];
const pad = (n: number) => String(n).padStart(2, '0');
const now = new Date();
const STAMP = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}_${pad(now.getHours())}-${pad(now.getMinutes())}`;

async function shot(page: Page, name: string): Promise<void> {
  if (!SHOTS) return;
  await page.screenshot({ path: `docs/screenshots/${STAMP}/${name}.png`, fullPage: true });
}

// Tamaño de teléfono (iPhone 12-15).
test.use({ viewport: { width: 390, height: 844 } });

test('crea, completa, persiste y elimina una tarea', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveURL(/\/tasks$/);

  const input = page.getByRole('textbox');
  await input.fill('Comprar pan');
  await input.press('Enter');

  const taskItem = page.locator('app-task-item').filter({ hasText: 'Comprar pan' });
  await expect(taskItem).toBeVisible();

  await taskItem.locator('ion-checkbox').click();
  await expect(taskItem.locator('ion-label')).toHaveClass(/done/);

  await shot(page, 'tasks-completed');
  await page.waitForTimeout(500);

  await page.reload();
  await expect(taskItem.locator('ion-label')).toHaveClass(/done/);

  const itemBox = await taskItem.locator('ion-item').boundingBox();
  if (!itemBox) throw new Error('No se encontró la fila de la tarea');

  await page.mouse.move(itemBox.x + itemBox.width - 20, itemBox.y + itemBox.height / 2);
  await page.mouse.down();
  await page.mouse.move(itemBox.x + 20, itemBox.y + itemBox.height / 2, { steps: 10 });
  await page.mouse.up();

  const deleteOption = taskItem.locator('ion-item-option');
  await expect(deleteOption).toBeVisible();
  await deleteOption.click();

  await expect(page.locator('app-task-item')).toHaveCount(0);
  await shot(page, 'tasks-empty');
});
