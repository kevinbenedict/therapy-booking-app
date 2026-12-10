import { expect, test } from '@playwright/test';
import { id } from '../src/i18n/id';

// Opening a deep link directly proves the SPA fallback works (also run against the deployed URL).
test('deep link /health loads directly', async ({ page }) => {
  await page.goto('/health');
  await expect(page.getByTestId('health-status')).toHaveText(id.health.running);
});
