import { expect, test, type Locator, type Page } from '@playwright/test';

// Capturas manuales: `SCREENSHOTS=1 npm run e2e` >> docs/screenshots/<fecha_hora>/.
const SHOTS = !!process.env['SCREENSHOTS'];
const pad = (n: number) => String(n).padStart(2, '0');
const now = new Date();
const STAMP = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}_${pad(now.getHours())}-${pad(now.getMinutes())}`;

async function shot(page: Page, name: string): Promise<void> {
  if (!SHOTS) return;
  // Sin hover ni foco sobre botones al capturar.
  await page.mouse.move(0, 0);
  await page.screenshot({ path: `docs/screenshots/${STAMP}/${name}.png`, fullPage: true });
}

async function swipeLeft(page: Page, element: Locator): Promise<void> {
  const box = await element.boundingBox();
  if (!box) throw new Error('No se encontró el elemento para deslizar');

  const y = box.y + box.height / 2;
  await page.mouse.move(box.x + box.width * 0.75, y);
  await page.mouse.down();
  await page.waitForTimeout(50);
  await page.mouse.move(box.x + 20, y, { steps: 20 });
  await page.mouse.up();
  await page.waitForTimeout(250);
}

async function createCategoryFromTasks(page: Page, name: string): Promise<void> {
  await page.locator('ion-chip').filter({ hasText: '+ Nueva' }).click();
  const form = page.locator('app-category-form');
  await expect(form).toBeVisible();
  await form.getByRole('textbox').fill(name);
  await form.getByRole('button', { name: 'Guardar' }).click();
  await expect(form).toHaveCount(0);
  await expect(page.locator('ion-chip').filter({ hasText: name })).toBeVisible();
}

async function addTask(page: Page, title: string): Promise<void> {
  const footer = page.locator('ion-footer');
  await footer.getByRole('textbox').fill(title);
  await footer.getByRole('button', { name: 'Agregar' }).click();
}

// Tamaño de teléfono (iPhone 12-15).
test.use({ viewport: { width: 390, height: 844 } });

// Sin animaciones ni ripple: overlays en estado final y capturas deterministas.
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    (window as unknown as { Ionic: unknown }).Ionic = {
      config: { animated: false, rippleEffect: false },
    };
  });
  // Sin red hacia Firebase: los tests no dependen del valor publicado en la consola.
  await page.route('**/*.googleapis.com/**', (route) => route.abort());
});

test('crea categoría, asigna tareas, filtra y persiste', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveURL(/\/tasks$/);

  await createCategoryFromTasks(page, 'Trabajo');

  await addTask(page, 'Comprar pan');
  const panTask = page.locator('app-task-item').filter({ hasText: 'Comprar pan' });
  await expect(panTask).toBeVisible();
  await expect(panTask.locator('.task-category')).toHaveText(/Trabajo/);

  await page.locator('ion-chip').filter({ hasText: 'Todas' }).click();
  await addTask(page, 'Pagar luz');
  const luzTask = page.locator('app-task-item').filter({ hasText: 'Pagar luz' });
  await expect(luzTask).toBeVisible();
  await expect(luzTask.locator('.category-dot')).toHaveCount(0);
  await shot(page, '01-tareas-con-categorias');

  await page.locator('ion-chip').filter({ hasText: 'Trabajo' }).click();
  await expect(page.locator('app-task-item')).toHaveCount(1);
  await expect(panTask).toBeVisible();
  await expect(luzTask).toHaveCount(0);
  await shot(page, '02-tareas-filtradas');

  await page.locator('ion-chip').filter({ hasText: 'Sin categoría' }).click();
  await expect(page.locator('app-task-item')).toHaveCount(1);
  await expect(luzTask).toBeVisible();

  await page.getByRole('link', { name: 'Categorías' }).click();
  await expect(page).toHaveURL(/\/categories$/);
  await expect(page.locator('ion-item-sliding').filter({ hasText: 'Trabajo' })).toBeVisible();
  await shot(page, '04-categorias');

  await page.locator('ion-back-button').click();
  await expect(page).toHaveURL(/\/tasks$/);

  await page.waitForTimeout(500);
  await page.reload();
  await expect(
    page.locator('app-task-item').filter({ hasText: 'Comprar pan' }).locator('.task-category'),
  ).toHaveText(/Trabajo/);
});

test('renombra, cambia categoría y elimina una tarea desde la hoja de acciones', async ({
  page,
}) => {
  await page.goto('/');
  await createCategoryFromTasks(page, 'Trabajo');
  await page.locator('ion-chip').filter({ hasText: 'Todas' }).click();
  await addTask(page, 'Comprar pan');

  const task = page.locator('app-task-item').filter({ hasText: 'Comprar pan' });
  await expect(task).toBeVisible();

  await task.locator('ion-item').click();
  const sheet = page.locator('ion-action-sheet');
  await expect(sheet).toBeVisible();
  await shot(page, '03-hoja-de-acciones');

  await sheet.getByRole('button', { name: 'Renombrar' }).click();
  const renameAlert = page.locator('ion-alert');
  await expect(renameAlert).toBeVisible();
  await expect(sheet).toBeHidden();
  await renameAlert.getByRole('textbox').fill('Comprar pan integral');
  await renameAlert.getByRole('button', { name: 'Guardar' }).click();
  await expect(renameAlert).toBeHidden();

  const renamedTask = page.locator('app-task-item').filter({ hasText: 'Comprar pan integral' });
  await expect(renamedTask).toBeVisible();

  await renamedTask.locator('ion-item').click();
  const categorySheet = page.locator('ion-action-sheet');
  await expect(categorySheet).toBeVisible();
  await categorySheet.getByRole('button', { name: 'Cambiar categoría' }).click();
  const categoryAlert = page.locator('ion-alert');
  await expect(categoryAlert.getByRole('radio', { name: 'Trabajo' })).toBeVisible();
  await expect(categorySheet).toBeHidden();
  await categoryAlert.getByRole('radio', { name: 'Trabajo' }).click();
  await categoryAlert.getByRole('button', { name: 'Guardar' }).click();
  await expect(categoryAlert).toBeHidden();
  await expect(renamedTask.locator('.task-category')).toHaveText(/Trabajo/);

  await renamedTask.locator('ion-item').click();
  const deleteSheet = page.locator('ion-action-sheet');
  await expect(deleteSheet).toBeVisible();
  await deleteSheet.getByRole('button', { name: 'Eliminar' }).click();
  await expect(page.locator('app-task-item')).toHaveCount(0);
});

test('crea, edita y elimina categorías desde su pantalla', async ({ page }) => {
  await page.goto('/categories');
  await expect(page).toHaveURL(/\/categories$/);

  await page.locator('ion-fab-button').click();
  let form = page.locator('app-category-form');
  await expect(form).toBeVisible();
  await form.getByRole('textbox').fill('Ocio');
  await form.locator('.color-swatch').nth(1).click();
  await shot(page, '05-formulario-categoria');
  await form.getByRole('button', { name: 'Guardar' }).click();
  await expect(form).toHaveCount(0);

  let row = page.locator('ion-item-sliding').filter({ hasText: 'Ocio' });
  await expect(row).toBeVisible();

  await swipeLeft(page, row.locator('ion-item'));
  const editOption = row.locator('ion-item-option').filter({ hasText: 'Editar' });
  await expect(editOption).toBeVisible();
  await editOption.click();

  form = page.locator('app-category-form');
  await expect(form).toBeVisible();
  await form.getByRole('textbox').fill('Ocio y tiempo libre');
  await form.getByRole('button', { name: 'Guardar' }).click();
  await expect(form).toHaveCount(0);

  row = page.locator('ion-item-sliding').filter({ hasText: 'Ocio y tiempo libre' });
  await expect(row).toBeVisible();
  // El deslizamiento anterior debe terminar de cerrarse antes de volver a deslizar.
  await expect(row).not.toHaveClass(/item-sliding-active-slide/);

  await swipeLeft(page, row.locator('ion-item'));
  const deleteOption = row.locator('ion-item-option').filter({ hasText: 'Eliminar' });
  await expect(deleteOption).toBeVisible();
  await deleteOption.click();

  const alert = page.locator('ion-alert');
  await expect(alert).toBeVisible();
  await expect(alert).toContainText('Sin categoría');
  await expect(row).not.toHaveClass(/item-sliding-active-slide/);
  await shot(page, '06-confirmar-eliminar-categoria');
  await alert.getByRole('button', { name: 'Eliminar' }).click();

  await expect(
    page.locator('ion-item-sliding').filter({ hasText: 'Ocio y tiempo libre' }),
  ).toHaveCount(0);
});

test('genera 5.000 tareas y solo pinta las visibles', async ({ page }) => {
  await page.goto('/tasks');
  await createCategoryFromTasks(page, 'Trabajo');
  await page.locator('ion-chip').filter({ hasText: 'Todas' }).click();

  await page.locator('ion-header ion-buttons[slot="start"] ion-button').click();
  await expect(page.locator('ion-chip').filter({ hasText: 'Todas (5000)' })).toBeVisible();

  // Con scroll virtual el DOM solo tiene las filas visibles más un buffer.
  const rendered = await page.locator('app-task-item').count();
  expect(rendered).toBeGreaterThan(0);
  expect(rendered).toBeLessThan(60);
  await shot(page, '07-5000-tareas-virtualizadas');

  await page
    .locator('cdk-virtual-scroll-viewport')
    .evaluate((viewport) => (viewport.scrollTop = viewport.scrollHeight));
  await expect(page.locator('app-task-item').filter({ hasText: 'Tarea 5000' })).toBeVisible();
});

test('con el flag apagado oculta categorías y bloquea /categories', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('remote-config:categories_enabled', 'false');
  });

  await page.goto('/tasks');
  await expect(page.locator('ion-chip')).toHaveCount(0);
  await expect(page.locator('ion-select')).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Categorías' })).toHaveCount(0);

  await addTask(page, 'Sin categoría');
  await expect(page.locator('app-task-item').filter({ hasText: 'Sin categoría' })).toBeVisible();

  await page.goto('/categories');
  await expect(page).toHaveURL(/\/tasks$/);
});
