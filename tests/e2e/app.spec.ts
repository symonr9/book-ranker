import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { fileURLToPath } from 'node:url';

// Covers are a network feature; e2e runs offline from Open Library so results are stable.
test.beforeEach(async ({ page }) => {
  await page.route(/openlibrary\.org|archive\.org/, (r) => r.abort());
});

test('demo opens part-ranked and head to head places a book', async ({ page }) => {
  await page.goto('./');
  await expect(page.getByText('Demo library of classics')).toBeVisible();
  await expect(page.locator('li.book')).toHaveCount(12);
  await page.getByRole('button', { name: 'Head to head' }).click();
  const panel = page.getByRole('region', { name: 'Which did you like more?' });
  // About 7 picks with the demo's star ratings; a click on a pair that was already answered is ignored.
  for (let i = 0; i < 20 && (await page.locator('li.book').count()) === 12; i++) {
    await panel.locator('.card').first().click();
  }
  await expect(page.locator('li.book')).toHaveCount(13);
  await page.reload();
  await expect(page.locator('li.book')).toHaveCount(13); // saved in IndexedDB
});

test('arrow keys pick', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'Head to head' }).click();
  await page.getByRole('region', { name: 'Which did you like more?' }).locator('.card').first().focus();
  const before = await page.locator('.panel .k').textContent();
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('.panel .k')).not.toHaveText(before ?? '');
});

test('imports a Goodreads export and counts only the read shelf by default', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'Import Goodreads file' }).click();
  const file = fileURLToPath(new URL('../fixtures/goodreads-sample.csv', import.meta.url));
  await page.locator('dialog input[type=file]').setInputFiles(file);
  await expect(page.getByRole('checkbox', { name: /read/ }).first()).toBeChecked();
  await page.getByRole('button', { name: /Import without covers/ }).click();
  await expect(page.getByText('Demo library of classics')).toHaveCount(0);
  await page.getByRole('button', { name: 'Head to head' }).click();
  await expect(page.getByText('Your first book')).toBeVisible();
  // The script-looking title shows as text.
  await expect(page.locator('img[src="x"]')).toHaveCount(0);
});

test('share draws a preview', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'Share your top books' }).click();
  await expect(page.getByRole('img', { name: /Your top 10 books/ })).toBeVisible();
});

test('no accessibility violations on the main screen and the import dialog', async ({ page }) => {
  await page.goto('./');
  const main = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag22aa']).analyze();
  expect(main.violations).toEqual([]);
  await page.getByRole('button', { name: 'Import Goodreads file' }).click();
  const dialog = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag22aa']).analyze();
  expect(dialog.violations).toEqual([]);
});

test('5,000 books stay responsive', async ({ page }) => {
  const rows = ['Book Id,Title,Author,My Rating,Exclusive Shelf'];
  for (let i = 1; i <= 5000; i++) rows.push(`${i},Book number ${i},Author ${i % 300},${(i % 5) + 1},read`);
  await page.goto('./');
  await page.getByRole('button', { name: 'Import Goodreads file' }).click();
  await page.locator('dialog input[type=file]').setInputFiles({ name: 'big.csv', mimeType: 'text/csv', buffer: Buffer.from(rows.join('\n')) });
  const t0 = Date.now();
  await page.getByRole('button', { name: /Import without covers/ }).click();
  await page.getByRole('button', { name: 'Head to head' }).click();
  await page.getByRole('button', { name: /Book number/ }).first().click(); // first book to #1
  for (let i = 0; i < 20; i++) await page.getByRole('region', { name: 'Which did you like more?' }).locator('.card').first().click();
  expect(Date.now() - t0).toBeLessThan(15_000);
});
