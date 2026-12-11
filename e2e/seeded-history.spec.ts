import { expect, test, type Page } from '@playwright/test';
import { DEMO_PASSWORD } from '../scripts/seed-data';
import { id } from '../src/i18n/id';

const supabaseConfigured = Boolean(process.env.VITE_SUPABASE_URL && process.env.VITE_SUPABASE_ANON_KEY);

async function logIn(page: Page, email: string) {
  await page.goto('/login');
  await page.getByLabel(id.auth.email, { exact: true }).fill(email);
  await page.getByLabel(id.auth.password, { exact: true }).fill(DEMO_PASSWORD);
  await page.getByRole('button', { name: id.auth.login }).click();
}

// Read-only checks against the full seed (`npm run seed`).
test.describe('full seed', () => {
  test.skip(!supabaseConfigured, 'Supabase env vars are not set (.env.local)');

  test('a seeded client sees past sessions with notes and an upcoming booking', async ({ page }) => {
    await logIn(page, 'klien1@demo.test');
    await expect(page).toHaveURL(/\/app$/);
    await page.goto('/app/appointments');

    const history = page.getByTestId('section-completed');
    await expect(history.getByTestId('appointment-card')).toHaveCount(2);
    await expect(history.getByTestId('state-badge').first()).toHaveText(id.appointments.states.completed);
    await history.getByTestId('notes-toggle').first().click();
    await expect(history.getByTestId('notes-text').first()).not.toBeEmpty();
    await expect(page.getByTestId('section-upcoming').getByTestId('appointment-card')).toHaveCount(1);
  });

  test('the main demo therapist has upcoming bookings', async ({ page }) => {
    await logIn(page, 'terapis1@demo.test');
    await expect(page).toHaveURL(/\/therapist$/);
    const upcoming = page.getByTestId('section-upcoming').getByTestId('appointment-card');
    await expect(upcoming.nth(1)).toBeVisible();
  });
});
