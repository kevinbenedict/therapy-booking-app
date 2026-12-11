import { expect, test } from '@playwright/test';
import { clients, DEMO_PASSWORD, therapists } from '../scripts/seed-data';
import { id } from '../src/i18n/id';

const supabaseConfigured = Boolean(process.env.VITE_SUPABASE_URL && process.env.VITE_SUPABASE_ANON_KEY);

// Needs `npm run seed`. Bookings cannot be cancelled, so every run books a random slot far in the
// future (Citra, a therapist who is not the main demo therapist) and leaves that appointment behind.
function randomSlotIso(slots: { weekday: number; hour: number }[]): string {
  const day = 24 * 60 * 60 * 1000;
  for (;;) {
    const offset = 40 + Math.floor(Math.random() * 700);
    const dateKey = new Date(Date.now() + 7 * 60 * 60 * 1000 + offset * day).toISOString().slice(0, 10);
    const jsDay = new Date(`${dateKey}T00:00:00Z`).getUTCDay();
    const weekday = jsDay === 0 ? 7 : jsDay;
    const options = slots.filter((slot) => slot.weekday === weekday);
    const slot = options[Math.floor(Math.random() * options.length)];
    if (slot) return new Date(`${dateKey}T${String(slot.hour).padStart(2, '0')}:00:00+07:00`).toISOString();
  }
}

test('two clients race for the same therapist and slot: exactly one wins', async ({ browser }, testInfo) => {
  test.skip(!supabaseConfigured, 'Supabase env vars are not set (.env.local)');
  const therapist = therapists[2];
  const [first, second] = clients;
  if (!therapist || !first || !second) throw new Error('Seed accounts missing');
  const slot = randomSlotIso(therapist.slots);
  const baseURL = testInfo.project.use.baseURL ?? 'http://localhost:5173';

  const pages = await Promise.all(
    [first, second].map(async (client) => {
      const page = await (await browser.newContext({ baseURL })).newPage();
      await page.goto('/login');
      await page.getByLabel(id.auth.email, { exact: true }).fill(client.email);
      await page.getByLabel(id.auth.password, { exact: true }).fill(DEMO_PASSWORD);
      await page.getByRole('button', { name: id.auth.login }).click();
      await expect(page).toHaveURL(/\/app$/);
      await page.goto(`/app/results?slot=${encodeURIComponent(slot)}`);
      const card = page.getByTestId('therapist-card').filter({ hasText: therapist.name });
      await card.getByTestId('therapist-choose').click();
      await expect(page.getByTestId('pay-button')).toBeVisible();
      return page;
    }),
  );

  await Promise.all(pages.map((page) => page.getByTestId('pay-button').click()));

  const outcomes = await Promise.all(
    pages.map(async (page) => {
      const won = page.getByTestId('confirmation-title');
      const lost = page.getByTestId('results-notice');
      await expect(won.or(lost)).toBeVisible({ timeout: 20_000 });
      if (await won.isVisible()) return 'won';
      await expect(lost).toHaveText(id.booking.errors.slotTaken);
      await expect(page).toHaveURL(/\/app\/results/);
      return 'lost';
    }),
  );
  expect([...outcomes].sort()).toEqual(['lost', 'won']);
});
