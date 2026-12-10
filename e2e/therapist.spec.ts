import { expect, test } from '@playwright/test';
import { DEMO_PASSWORD, therapists } from '../scripts/seed-data';
import { id } from '../src/i18n/id';

const supabaseConfigured = Boolean(process.env.VITE_SUPABASE_URL && process.env.VITE_SUPABASE_ANON_KEY);

// Needs `npm run seed`. Each project uses its own therapist because they run in parallel.
// The test restores what it changes; if it fails halfway, run the seed again.
test('therapist profile and availability changes persist after reload', async ({ page }, testInfo) => {
  test.skip(!supabaseConfigured, 'Supabase env vars are not set (.env.local)');
  const therapist = therapists[testInfo.project.name === 'mobile' ? 3 : 4];
  if (!therapist) throw new Error('Seed therapist missing');

  await page.goto('/login');
  await page.getByLabel(id.auth.email, { exact: true }).fill(therapist.email);
  await page.getByLabel(id.auth.password, { exact: true }).fill(DEMO_PASSWORD);
  await page.getByRole('button', { name: id.auth.login }).click();
  await expect(page).toHaveURL(/\/therapist$/);

  await page.getByRole('link', { name: id.therapistHome.profileLink }).click();
  const bio = page.getByLabel(id.therapistProfile.bio, { exact: true });
  const original = await bio.inputValue();
  for (const value of [`${original} (uji)`, original]) {
    await bio.fill(value);
    await page.getByTestId('profile-save').click();
    await expect(page.getByRole('status')).toHaveText(id.common.saved);
    await page.reload();
    await expect(bio).toHaveValue(value);
  }

  await page.goto('/therapist/availability');
  const cell = page.getByTestId('slot-2-12');
  for (const pressed of ['true', 'false']) {
    await cell.click();
    await page.getByTestId('availability-save').click();
    await expect(page.getByRole('status')).toHaveText(id.common.saved);
    await page.reload();
    await expect(cell).toHaveAttribute('aria-pressed', pressed);
  }
});
