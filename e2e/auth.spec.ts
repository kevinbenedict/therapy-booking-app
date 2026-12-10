import { expect, test } from '@playwright/test';
import { id } from '../src/i18n/id';

const supabaseConfigured = Boolean(process.env.VITE_SUPABASE_URL && process.env.VITE_SUPABASE_ANON_KEY);
const therapistEmail = process.env.E2E_THERAPIST_EMAIL;
const therapistPassword = process.env.E2E_THERAPIST_PASSWORD;
const emailDomain = process.env.E2E_EMAIL_DOMAIN ?? 'mailinator.com';

test('signed-out visitors are sent to the login page', async ({ page }) => {
  for (const path of ['/', '/app', '/therapist']) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByRole('heading', { level: 1, name: id.auth.loginTitle })).toBeVisible();
  }
});

test('a new client can sign up, is kept out of therapist routes, and can log out', async ({ page }, testInfo) => {
  test.skip(!supabaseConfigured, 'Supabase env vars are not set (.env.local)');
  const email = `e2e-${testInfo.project.name}-${Date.now()}@${emailDomain}`;

  await page.goto('/signup');
  await page.getByLabel(id.auth.name, { exact: true }).fill('Klien Uji');
  await page.getByLabel(id.auth.email, { exact: true }).fill(email);
  await page.getByLabel(id.auth.password, { exact: true }).fill('password-uji-123');
  await page.getByRole('button', { name: id.auth.signup }).click();

  await expect(page).toHaveURL(/\/app$/);
  await expect(page.getByRole('heading', { name: id.clientHome.title })).toBeVisible();

  await page.goto('/therapist');
  await expect(page).toHaveURL(/\/app$/);

  await page.getByRole('button', { name: id.auth.logout }).click();
  await expect(page).toHaveURL(/\/login$/);
});

test('a therapist account lands on the therapist home and is kept out of client routes', async ({ page }) => {
  test.skip(!supabaseConfigured || !therapistEmail || !therapistPassword, 'No test therapist configured');

  await page.goto('/login');
  await page.getByLabel(id.auth.email, { exact: true }).fill(therapistEmail ?? '');
  await page.getByLabel(id.auth.password, { exact: true }).fill(therapistPassword ?? '');
  await page.getByRole('button', { name: id.auth.login }).click();

  await expect(page).toHaveURL(/\/therapist$/);
  await page.goto('/app');
  await expect(page).toHaveURL(/\/therapist$/);
});
