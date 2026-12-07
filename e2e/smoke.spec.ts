import { expect, test } from '@playwright/test';
import { id } from '../src/i18n/id';

test('home page loads', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1, name: id.appName })).toBeVisible();
});

// Opening a deep link directly proves the SPA fallback works (also run against the deployed URL).
test('deep link /health loads directly', async ({ page }) => {
  await page.goto('/health');
  await expect(page.getByTestId('health-status')).toHaveText(id.health.running);
});
