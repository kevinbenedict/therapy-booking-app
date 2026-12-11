import { devices, expect, test, type Page } from '@playwright/test';
import { DEMO_PASSWORD, therapists } from '../scripts/seed-data';
import { id } from '../src/i18n/id';

const supabaseConfigured = Boolean(process.env.VITE_SUPABASE_URL && process.env.VITE_SUPABASE_ANON_KEY);
const emailDomain = process.env.E2E_EMAIL_DOMAIN ?? 'mailinator.com';
const DAY = 24 * 60 * 60 * 1000;

// A random far-future date, because bookings cannot be cancelled. Never a Tuesday:
// therapist.spec.ts toggles Tuesday 12:00 while this test expects 12:00 to be empty.
function randomDate(): { dateKey: string; weekday: number } {
  for (;;) {
    const offset = 40 + Math.floor(Math.random() * 700);
    const dateKey = new Date(Date.now() + offset * DAY).toISOString().slice(0, 10);
    const jsDay = new Date(`${dateKey}T00:00:00Z`).getUTCDay();
    if (jsDay !== 2) return { dateKey, weekday: jsDay === 0 ? 7 : jsDay };
  }
}

const slotUrl = (dateKey: string, hour: number) =>
  `/app/results?slot=${encodeURIComponent(new Date(`${dateKey}T${hour}:00:00+07:00`).toISOString())}`;

// "Simulate time" for this browser session only.
async function setClock(page: Page, target: number) {
  await page.evaluate(
    (offset) => window.sessionStorage.setItem('app-clock-offset-ms', String(offset)),
    target - Date.now(),
  );
  await page.reload();
}

async function logIn(page: Page, email: string) {
  await page.goto('/login');
  await page.getByLabel(id.auth.email, { exact: true }).fill(email);
  await page.getByLabel(id.auth.password, { exact: true }).fill(DEMO_PASSWORD);
  await page.getByRole('button', { name: id.auth.login }).click();
}

test('demo script: book, live update, ongoing, complete, read notes', async ({ browser }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'Creates its own phone and laptop contexts');
  test.skip(!supabaseConfigured, 'Supabase env vars are not set (.env.local)');
  test.setTimeout(120_000);
  const therapist = therapists[1]; // Not the main demo therapist, to keep that schedule clean.
  if (!therapist) throw new Error('Seed therapist missing');
  const baseURL = testInfo.project.use.baseURL ?? 'http://localhost:5173';
  const { dateKey, weekday } = randomDate();
  const slotStart = new Date(`${dateKey}T10:00:00+07:00`).getTime();

  const phone = await (await browser.newContext({ ...devices['Pixel 5'], baseURL })).newPage();
  const laptop = await (await browser.newContext({ ...devices['Desktop Chrome'], baseURL })).newPage();

  await logIn(laptop, therapist.email);
  await expect(laptop.locator('[data-realtime="ready"]')).toBeVisible();
  // The database listener can lag slightly behind the channel's "subscribed" reply.
  await laptop.waitForTimeout(2000);

  // 1. Sign up on the phone.
  await phone.goto('/signup');
  await phone.getByLabel(id.auth.name, { exact: true }).fill('Klien Demo');
  await phone.getByLabel(id.auth.email, { exact: true }).fill(`e2e-demo-${Date.now()}@${emailDomain}`);
  await phone.getByLabel(id.auth.password, { exact: true }).fill('password-uji-123');
  await phone.getByRole('button', { name: id.auth.signup }).click();
  await expect(phone).toHaveURL(/\/app$/);

  // 2 and 3. Search 10:00, pick a therapist, pay.
  await phone.goto(slotUrl(dateKey, 10));
  await expect(phone.getByTestId('therapist-card').nth(2)).toBeVisible();
  await phone
    .getByTestId('therapist-card')
    .filter({ hasText: therapist.name })
    .getByTestId('therapist-choose')
    .click();
  await phone.getByTestId('pay-button').click();
  await expect(phone.getByTestId('confirmation-title')).toBeVisible();
  const appointmentId = new URL(phone.url()).pathname.split('/').pop() ?? '';

  // 4. The laptop shows it live.
  await expect(laptop.getByText(id.appointments.newBooking)).toBeVisible({ timeout: 15_000 });
  const onLaptop = laptop.locator(`[data-appointment-id="${appointmentId}"]`);
  await expect(onLaptop).toBeVisible();

  // 5. Jump into the slot: both sides show "ongoing".
  await phone.goto('/app/appointments');
  await setClock(phone, slotStart + 60_000);
  await setClock(laptop, slotStart + 60_000);
  const onPhone = phone.locator(`[data-appointment-id="${appointmentId}"]`);
  await expect(onPhone.getByTestId('state-badge')).toHaveText(id.appointments.states.ongoing);
  await expect(onLaptop.getByTestId('state-badge')).toHaveText(id.appointments.states.ongoing);
  await expect(phone.locator('[data-realtime="ready"]')).toBeVisible();
  await phone.waitForTimeout(2000);

  // 6. Complete with notes.
  await onLaptop.click();
  await expect(laptop.getByText(id.detail.notice)).toBeVisible();
  const notes = `Catatan demo ${appointmentId.slice(0, 8)}`;
  await laptop.getByTestId('notes-field').fill(notes);
  await laptop.getByTestId('complete-button').click();
  await laptop.getByTestId('complete-confirm').click();
  await expect(laptop.getByTestId('notes-text')).toHaveText(notes);

  // 7. The phone updates without a reload, and the client reads the notes.
  await expect(onPhone.getByTestId('state-badge')).toHaveText(id.appointments.states.completed, {
    timeout: 15_000,
  });
  await onPhone.getByTestId('notes-toggle').click();
  await expect(onPhone.getByTestId('notes-text')).toHaveText(notes);

  // 8. Empty slot, then an availability change shows up in search (and is restored).
  await phone.goto(slotUrl(dateKey, 12));
  await setClock(phone, Date.now());
  await expect(phone.getByTestId('results-empty')).toBeVisible();
  await laptop.goto('/therapist/availability');
  const cell = laptop.getByTestId(`slot-${weekday}-12`);
  for (const visible of [true, false]) {
    await cell.click();
    await laptop.getByTestId('availability-save').click();
    await expect(laptop.getByRole('status')).toHaveText(id.common.saved);
    await phone.reload();
    const card = phone.getByTestId('therapist-card').filter({ hasText: therapist.name });
    if (visible) await expect(card).toBeVisible();
    else await expect(phone.getByTestId('results-empty')).toBeVisible();
  }
});
