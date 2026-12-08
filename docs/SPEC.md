# Therapy Booking App: Agent Build Spec (Prototype)

*Version 1.0. Derived from the Prototype Scope Document v1.0, including the owner's edits (Indonesian UI). If this spec and the scope document ever conflict, the scope document wins; record the conflict in `docs/DECISIONS.md` and continue with the scope document's version.*

## 1. Read this first

You are building a **prototype** of a therapy booking web app. It will be shown in a guided demo to a potential client, with the owner present. It is not production software and will never hold real data. Optimize for: **the demo flow works flawlessly on a phone, looks polished, and nothing outside the scope gets built.**

### Working rules (MUST follow)

1. **Scope is a hard boundary.** Build only what section 4 lists. If a feature is not in 'In scope', do not build it, even if it seems small or obviously useful. Write the idea in `docs/MVP_BACKLOG.md` instead.
2. **Work milestone by milestone** (section 11), in order. Do not start a milestone until the previous one meets its definition of done, including passing tests.
3. **Ambiguity:** pick the simplest interpretation that fits the scope, write a one-line entry in `docs/DECISIONS.md` (what, why), and keep going. Stop and ask the owner only when you are blocked (missing credentials, a destructive action, a real conflict with the scope).
4. **Tests are part of the work.** A task is not done until its tests exist and pass (section 10).
5. **Security basics are non-negotiable** (section 7), even in a prototype.
6. **Small commits** with clear messages. Update `docs/PROGRESS.md` at the end of every milestone (what is done, what is deliberately skipped, known issues).
7. **No new dependencies** beyond the list in section 3 without a `docs/DECISIONS.md` entry that explains why. Exception: shadcn/ui and the packages its components require (Radix, lucide-react, sonner, react-day-picker and similar).
8. **Keep code simple and readable.** No premature abstraction. The only deliberate abstractions are the payment provider interface (6.6) and the app clock (6.7).

### Things only the owner can provide (ask only when needed)

- Supabase project URL and anon key (or permission to use local Supabase via the CLI)
- The Supabase service role key, for the seed script only, supplied through a local environment variable and never committed
- Hosting choice (Vercel or Cloudflare Pages) and deploy access
- The demo date

## 2. Product context and goals

**Problem.** Therapists take bookings manually over WhatsApp, each in their own way. No shared process, no central record, no history.

**Product.** A web app where clients pick a date and an hourly slot, see the therapists available for that slot, book one, and later read the therapist's session notes. Therapists manage their own profile, weekly availability and appointments, and complete sessions with notes.

**Prototype goals**

- The full main flow runs end to end on the potential client's own phone without errors.
- A booking takes under 2 minutes from login to confirmation.
- A booking made on one device appears live on the therapist's device.
- The owner can trigger the 'ongoing' state on demand during the demo.

**Language:** the UI is in **Indonesian**. Code, identifiers, comments, commit messages and docs are in English.

## 3. Fixed technical decisions

| Area | Decision |
| --- | --- |
| Front end | React 19 + Vite + TypeScript (strict mode), mobile-first (design at 390px width first) |
| Routing | `react-router-dom` |
| Styling | Tailwind CSS v4 through the @tailwindcss/vite plugin (no tailwind.config.js). Theme tokens live in src/index.css |
| UI components | shadcn/ui (new-york style, Radix based). Config in components.json; components are copied into src/components/ui with npx shadcn@latest add. Import alias @/ points to src/ (set in tsconfig.json and vite.config.ts) |
| Icons | lucide-react only (shadcn's default), as named imports |
| Backend | Supabase: Auth (email and password), Postgres, Row Level Security, Realtime |
| Client library | `@supabase/supabase-js` v2 |
| Dates and time zones | `date-fns` and `date-fns-tz` |
| Unit and component tests | Vitest + React Testing Library |
| Database tests | pgTAP via `supabase test db` |
| End-to-end tests | Playwright |
| Hosting | Vercel or Cloudflare Pages (static, free tier). Add SPA fallback: `vercel.json` rewrite to `/index.html`, or a `_redirects` file for Cloudflare |
| Local development | Supabase CLI local stack (needs Docker). If Docker is unavailable, use a dedicated dev Supabase project and ask the owner for credentials |
| Mobile wrapper | Capacitor (or similar) later, **not now**. Just avoid patterns that would block it: no reliance on browser-only APIs, no hard-coded absolute URLs, no multi-window flows |

**Environment variables** (provide `.env.example`; never commit real values):

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`
- `VITE_DEMO_MODE` (`true` shows the simulate-time control)
- `SUPABASE_SERVICE_ROLE_KEY` (**seed script only**, never read by front-end code)

### Suggested repository layout

```
/
├─ AGENTS.md              short pointer to docs/SPEC.md plus the working rules above
├─ docs/                  SPEC.md, DECISIONS.md, PROGRESS.md, MVP_BACKLOG.md, DEMO_SCRIPT.md
├─ supabase/
│  ├─ migrations/         versioned SQL: schema, RLS, functions, triggers
│  └─ tests/              pgTAP tests
├─ scripts/seed.ts        idempotent seed (uses the service role key)
├─ src/
│  ├─ app/                routes, role guards, layout
│  ├─ features/           auth, booking, appointments, therapist (profile, availability)
│  ├─ lib/                cn() helper (utils.ts), supabase client, time utils, app clock, payment provider
│  ├─ i18n/id.ts          all UI strings (Indonesian)
│  └─ components/         shared components; ui/ holds the shadcn/ui components
├─ e2e/                   Playwright tests
└─ .env.example
```

## 4. Scope

### In scope (build these)

1. Email and password sign-up and login for clients; login for seeded therapists
2. Role-based access control (client, therapist), enforced in the database
3. Client booking flow: date and hourly slot, then available therapists, then mock payment, then confirmation
4. Client appointment list: upcoming, ongoing, awaiting completion, completed (with session notes)
5. Therapist profile: bio, service name, service description, price (editable by the therapist)
6. Therapist weekly recurring availability grid
7. Therapist appointment list and calendar view
8. Appointment lifecycle, with the 'ongoing' state visible on both sides
9. Therapist completion flow: confirm the treatment finished, write notes, save
10. Live updates (Supabase Realtime)
11. Simulate-time control for demos
12. Seed data: several loginable therapists, fictional clients, a few completed past appointments with notes

### Out of scope (DO NOT BUILD; log ideas in `docs/MVP_BACKLOG.md`)

- Cancelling or rescheduling, by either side (bookings are **non-cancellable**; do not add buttons, endpoints or policies for it)
- No-show handling
- Auto-close or reminders for appointments the therapist never completes
- Real payments, refunds, fees
- Email notifications, email verification, password reset
- Editing notes after saving, or edit history
- Date-specific blocking and time off
- Ratings and reviews
- Therapist self-registration, therapist search and filtering
- Service catalog or multiple services per therapist
- Admin panel
- Multi-language switching (Indonesian only; but keep strings in `i18n/id.ts` so English can be added later)
- Capacitor or any native wrapper
- Legal, privacy and security hardening beyond section 7
- Dark mode or theme switching (the `dark:` classes inside shadcn components stay inert; no dark token block)

## 5. Roles and permissions

| Capability | Client | Therapist | Not logged in |
| --- | --- | --- | --- |
| Sign up (always becomes `client`) | yes | n/a | yes |
| Search available therapists for a slot | yes | no | no |
| Book an appointment | yes (as self) | no | no |
| Read own appointments | yes | yes (those assigned to them) | no |
| Read the notes of an appointment | yes (own, once completed) | yes (own appointments) | no |
| Complete an appointment and write notes | no | yes (own appointments only) | no |
| Edit own profile and availability | name only | yes | no |
| Read therapist profiles (name, bio, service, price) | yes | yes | no |
| Read other users' appointments or clients' details | **never** | **never** (only clients on their own appointments) | no |

- The UI routes by role (`/app/...` for clients, `/therapist/...` for therapists), but the **database enforces every rule**. Never rely on hidden buttons.
- A user must not be able to change their own role by any means (API call, metadata, or otherwise).

## 6. Domain rules

### 6.1 Slots

- Time zone is **WIB (Asia/Jakarta, UTC+7, no daylight saving)**. Store all timestamps as UTC (`timestamptz`); display in WIB.
- Slots are fixed one-hour blocks. Bookable hours are **08:00 to 18:00 WIB**: 10 slots per day, from 08:00-09:00 to 17:00-18:00. The last slot starts at 17:00.
- Every appointment lasts exactly one hour. There is no duration field.
- Availability is a **weekly recurring grid**: 7 days (Monday to Sunday) by 10 hours. A slot is bookable for a therapist when its weekday and hour are toggled on **and** no appointment exists for that therapist at that start time.
- Past slots, and slots that have already started, cannot be booked.

### 6.2 Booking

- One service and one price per therapist; they live on the therapist record.
- Booking is **instant**: no therapist approval.
- Double booking is impossible: unique constraint on (`therapist_id`, `slot_start`). If two clients race for a slot, the loser sees the friendly message in section 9 and returns to the results.
- Not enforced in the prototype: a client booking two therapists at the same hour.

### 6.3 Appointment lifecycle

Only two facts are stored: the appointment exists (booked) and `completed_at` is set. Everything else is derived from the **app clock** (6.7).

| State | Rule | UI label (Indonesian) |
| --- | --- | --- |
| Booked | not completed, now is before slot start | `Dijadwalkan` |
| Ongoing | not completed, now is within \[slot start, slot end) | `Sedang berlangsung` |
| Awaiting completion | not completed, now is at or after slot end | `Menunggu penyelesaian` (client sees this label; the therapist also sees a highlighted flag) |
| Completed | `completed_at` is set | `Selesai` |

Implement this as one pure function `getAppointmentState(appointment, now)` in `src/lib` and use it everywhere. Both client and therapist views must show 'ongoing' at the same moment for the same appointment.

### 6.4 Completion and session notes

- The therapist opens an ongoing or awaiting appointment, confirms the treatment finished, writes notes, saves. This sets `completed_at` and stores the notes in one atomic operation.
- The therapist can open the completion flow only when the app clock is at or after slot start (enforced in the UI using the app clock; see 6.7 for why the server does not enforce it).
- Notes are saved **once**. No editing, no drafts persisted on the server.
- Notes are readable by **both** the therapist and the client of that appointment, and nobody else. The client sees them only after completion.
- The notes screen must show the therapist a notice that the client will read the notes (string in section 9).

### 6.5 Seed and fictional data

- All data is fictional. No real names, phone numbers or health details.
- See section 8 for the exact seed requirements.

### 6.6 Mock payment

- Define `PaymentProvider` with one method `pay(amountIdr, context)` that resolves to `{ status: 'mock_paid' }`.
- `MockPaymentProvider` waits about 1 second (so the screen feels real), then succeeds. It never fails.
- The booking flow calls the provider, then calls `book_appointment`. The server sets `payment_status = 'mock_paid'`; the client never sends a payment status.
- A real provider will replace the mock in the MVP without changing the booking flow.

### 6.7 App clock and simulate-time

- All 'now' logic in the front end goes through one `useNow()` hook / `getNow()` function backed by an **offset in milliseconds** added to the real time. Never call `Date.now()` or `new Date()` directly in feature code (add a lint rule or test for it).
- The offset lives in `sessionStorage` and affects only the current browser session.
- A small floating control, visible **only when `VITE_DEMO_MODE=true`**, offers: +1 hour, +1 day, 'jump to start of my next appointment', and reset. The clock ticks and re-derives states at least every 30 seconds.
- Because simulated time exists only in the browser, the server only enforces real time for booking (slots must be in the future by the real clock) and does **not** check time when completing an appointment.

## 7. Security rules (MUST)

- Row Level Security is **enabled on every table** in `public`, with explicit policies. No table is left open.
- The Supabase **service role key is never used in front-end code** and never committed. Only the anon key ships to the browser.
- Clients and therapists have no direct `insert`, `update` or `delete` on `appointments` or `session_notes`. Writes go only through the `security definer` functions in 8.3.
- `security definer` functions MUST set `search_path = public`, check `auth.uid()` and the caller's role, and have `execute` granted to `authenticated` only (revoked from `anon` and `public`).
- Sign-up always creates `role = 'client'` through a database trigger that **ignores any role sent from the client** (including `raw_user_meta_data`). Users cannot update `profiles.role`: grant update on `name` only, or use a trigger that rejects role changes.
- Email confirmation is turned off in the Supabase Auth settings for the prototype (the free tier email sender is heavily rate-limited). Record this in `docs/PROGRESS.md` as a known prototype shortcut.
- Do not log passwords, tokens or notes content.

## 8. Data model

Implement as versioned SQL migrations. The schema below refines the scope document's sketch: notes live in their own table (so the client can read notes only after completion without column-level security tricks), and all writes go through functions.

### 8.1 Tables

```sql
create type app_role as enum ('client', 'therapist');

create table profiles (
  id uuid primary key references auth.users on delete cascade,
  role app_role not null default 'client',
  name text not null,
  created_at timestamptz not null default now()
);

create table therapists (
  id uuid primary key references profiles (id) on delete cascade,
  bio text not null default '',
  service_name text not null,
  service_description text not null default '',
  price_idr integer not null check (price_idr >= 0)
);

create table availability (
  therapist_id uuid not null references therapists (id) on delete cascade,
  weekday smallint not null check (weekday between 1 and 7),  -- ISO: 1 = Monday
  hour smallint not null check (hour between 8 and 17),       -- WIB start hour
  primary key (therapist_id, weekday, hour)
);

create table appointments (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references profiles (id),
  therapist_id uuid not null references therapists (id),
  slot_start timestamptz not null,
  payment_status text not null default 'mock_paid' check (payment_status = 'mock_paid'),
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  unique (therapist_id, slot_start)
);

create table session_notes (
  appointment_id uuid primary key references appointments (id) on delete cascade,
  notes text not null check (length(trim(notes)) > 0),
  saved_at timestamptz not null default now()
);
```

Validate on-the-hour start and the 08:00 to 17:00 WIB range inside `book_appointment` (not in CHECK constraints, because time zone functions are not immutable).

### 8.2 Row Level Security policies

| Table | Select | Insert / update / delete |
| --- | --- | --- |
| `profiles` | own row; any row with `role = 'therapist'`; a client's row when that client has an appointment with the caller (therapist) | update own `name` only; no insert (trigger creates rows); no delete |
| `therapists` | any authenticated user | update own row only (therapist) |
| `availability` | own rows (therapist). Clients do not read it directly; they use the search function | insert and delete own rows (therapist) |
| `appointments` | rows where `client_id = auth.uid()` or `therapist_id = auth.uid()` | none (functions only) |
| `session_notes` | only when the caller is the client or the therapist of the linked appointment | none (functions only) |

Use a small `security definer` helper (for example `current_app_role()`) to look up the caller's role, to avoid recursive policies.

### 8.3 Functions (RPC)

| Function | Behavior |
| --- | --- |
| `search_available_therapists(p_slot_start timestamptz)` | Caller must be a client. Slot must be in the future, on the hour, within 08:00 to 17:00 WIB. Returns therapists (id, name, bio, service name, service description, price) whose availability has a row for that WIB weekday and hour **and** who have no appointment at `p_slot_start`. Returns no appointment or client data. |
| `book_appointment(p_therapist_id uuid, p_slot_start timestamptz)` | Caller must be a client. Validates slot (future, on the hour, in range) and that the therapist has the slot toggled on. Inserts the appointment with `client_id = auth.uid()` and `payment_status = 'mock_paid'`. On a unique violation, raises an error whose message is `slot_taken`. Other validation failures raise `invalid_slot` or `therapist_unavailable`. Returns the new appointment. |
| `complete_appointment(p_appointment_id uuid, p_notes text)` | Caller must be the therapist of the appointment. Fails (`already_completed`) if `completed_at` is set. Fails (`empty_notes`) on blank notes. In one transaction sets `completed_at = now()` and inserts the `session_notes` row. Does **not** check the time (see 6.7). |

The front end maps these error messages to the Indonesian strings in section 9.

### 8.4 Triggers

- `on auth.users insert` creates a `profiles` row with `role = 'client'` and `name` taken from sign-up metadata (fallback: the email's local part).

### 8.5 Realtime

- Enable Realtime on `appointments`. RLS applies to Realtime, so each user only receives their own rows.
- Therapist dashboard: subscribe to inserts for their appointments, show a toast (`Pemesanan baru`), and refresh the list.
- Client appointments: subscribe to updates so a completed appointment and its notes appear without a reload.
- If a subscription drops, fall back to refetching on window focus.

### 8.6 Seed requirements (`scripts/seed.ts`, idempotent)

- Create **real Supabase auth users** (using the service role key, run locally by the owner) for **5 therapists** and **3 clients**, with known demo passwords listed in `docs/DEMO_SCRIPT.md` (fictional emails such as `terapis1@demo.test`). Therapists get `role = 'therapist'` and a row in `therapists`.
- Indonesian fictional names, bios, service names, descriptions and prices (IDR, for example 150000 to 400000).
- Varied availability so search results differ by slot. Guarantee all of these on an ordinary weekday: at least 3 therapists available at 10:00; exactly 1 available at some other slot; **none** available at some slot (so the empty state can be demoed). Every weekday has at least some availability.
- At least 4 completed past appointments (for example 3, 7, 14 and 21 days before the seed date, at valid slots) between the demo clients and different therapists, each with realistic Indonesian session notes.
- One of the therapists is the 'main' demo therapist and has at least 2 upcoming booked appointments.
- Re-running the seed must not create duplicates.

## 9. UI requirements

### 9.1 Screens and routes

| Route | Role | Screen |
| --- | --- | --- |
| `/login`, `/signup` | public | Email and password forms. Sign-up asks for name, email, password. After auth, redirect by role. |
| `/app` | client | Booking search: date picker and a grid of the 10 hourly slots, then a button to search |
| `/app/results` | client | Available therapists for the chosen slot: name, bio, service name and description, price. Pick one. Empty state if none. |
| `/app/pay` | client | Summary (therapist, slot, price) and a 'Bayar' button using the mock provider |
| `/app/confirmation/:id` | client | Confirmation with appointment details |
| `/app/appointments` | client | Sections for upcoming, ongoing, awaiting completion and completed; completed items expand to show notes |
| `/therapist` | therapist | Dashboard: today's and upcoming appointments, new-booking toast, flag for awaiting-completion items |
| `/therapist/calendar` | therapist | Week calendar view of appointments |
| `/therapist/appointments/:id` | therapist | Appointment detail; completion flow when allowed |
| `/therapist/availability` | therapist | Weekly grid, 7 columns by 10 rows, toggle cells |
| `/therapist/profile` | therapist | Edit bio, service name, service description, price |

Guards: unauthenticated users go to `/login`; a client opening `/therapist/*` (or the reverse) is redirected to their own home.

### 9.2 Quality bar

- Mobile-first; all flows fully usable at 390px width, and still tidy on desktop (centered column or sensible two-column layout).
- Tap targets at least 44px. Form fields have labels. Contrast is readable.
- Every screen has loading, empty and error states. No raw error text from Supabase is ever shown.
- Disable buttons while a request is in flight to prevent double submits.
- Formatting: dates with `id-ID` locale in WIB; prices as `Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 })`; 24-hour times.
- Calm, clean visual style suited to a wellness product. Keep it consistent; reuse a small set of components.
- No console errors or warnings during the demo script.
- Build all UI from shadcn/ui components in `src/components/ui`. Add them with `npx shadcn@latest add <name>` and never hand-write lookalikes. Use Calendar with Popover for date selection and Sonner for toasts.
- Theme the tokens at the top of `src/index.css` (colors, radius, font) so the app does not ship with default shadcn styling. Use semantic classes such as `bg-primary` and `text-muted-foreground`, not hard-coded colors.
- Icons come only from `lucide-react`, as named imports. Icon-only buttons have an accessible label from `src/i18n/id.ts`; decorative icons use `aria-hidden`.

### 9.3 Required strings (Indonesian; put all UI text in `src/i18n/id.ts`)

| Situation | Text |
| --- | --- |
| Slot already booked | `Slot ini baru saja dipesan. Silakan pilih waktu lain.` |
| No therapist available | `Tidak ada terapis yang tersedia pada waktu ini. Coba pilih jam lain.` |
| Notes notice for the therapist | `Catatan ini dapat dibaca oleh klien.` |
| Past slot attempted | `Waktu ini sudah lewat. Silakan pilih waktu lain.` |
| New booking toast | `Pemesanan baru` |
| Payment button | `Bayar` |
| States | `Dijadwalkan`, `Sedang berlangsung`, `Menunggu penyelesaian`, `Selesai` |
| Generic error | `Terjadi kesalahan. Silakan coba lagi.` |
| Wrong credentials | `Email atau kata sandi salah.` |

Other strings: write natural, polite Indonesian (use 'Anda' for the formal you). Flag in `docs/PROGRESS.md` that the copy should be reviewed by a native speaker.

Generated shadcn components contain hard-coded English text, such as the dialog close label and the calendar navigation labels. Localize each one to Indonesian when it is added, take the strings from `src/i18n/id.ts`, and log the edit in `docs/DECISIONS.md`. The calendar uses the Indonesian date-fns locale with Monday as the first day of the week.

## 10. Tests (write them as you go)

| Layer | Tool | Must cover |
| --- | --- | --- |
| Unit | Vitest | **Time utils:** WIB display of UTC timestamps; building the 10 slots for a date; slot start to UTC conversion; behavior around midnight WIB (17:00 WIB is 10:00 UTC; 00:00 WIB is 17:00 UTC the previous day); ISO weekday mapping, including Sunday as 7. **Lifecycle:** `getAppointmentState` at exactly slot start, one second before, exactly slot end, and when completed. **App clock:** offset applied, reset, persisted in `sessionStorage`. **Payment:** mock provider resolves `mock_paid`. **Error mapping:** each RPC error maps to its Indonesian message. |
| Database | pgTAP | **Sign-up:** a new user gets role `client`, even when metadata asks for `therapist`. **Role escalation:** a client cannot update `profiles.role`. **Appointments RLS:** a client sees only their own; a therapist sees only theirs; an unrelated client or therapist sees none. **Notes RLS:** readable by that client and that therapist only; unrelated users see nothing. **Direct writes:** inserts and updates on `appointments` and `session_notes` fail for authenticated users. **`book_appointment`:** succeeds for a valid slot; fails for a past slot, an off-the-hour time, hours outside 08:00 to 17:00 WIB, a slot the therapist has not toggled on, and a therapist caller; a second booking of the same therapist and slot returns `slot_taken`. **`search_available_therapists`:** excludes booked therapists, excludes therapists without that weekday and hour, and exposes no client data. **`complete_appointment`:** only the owning therapist; fails when already completed or notes are blank; sets `completed_at` and creates the note atomically. **Therapist and availability tables:** a therapist edits only their own rows. |
| Component | Vitest + React Testing Library | Role guards redirect correctly. Availability grid toggles cells and saves. Search shows results, the empty state, and disables past slots. Payment screen shows the mock flow and handles `slot_taken` by showing the message and returning to results. The notes screen shows the notice. Client history shows notes only for completed appointments. |
| End to end | Playwright against local Supabase | The **demo script** (section 12) as one test, using two browser contexts (client and therapist). A **race test**: two client contexts book the same therapist and slot at the same moment; exactly one succeeds and the other sees the slot-taken message. Role redirect checks. |

Rules:

- Add `data-testid` attributes to key interactive elements (slot cells, therapist cards, pay button, notes field, state badges).
- Tests must be deterministic: control the clock through the app clock offset; do not depend on the real current time or on seed-relative dates without computing them.
- Run the full suite (unit, component, pgTAP, then e2e) at the end of every milestone. All must pass before moving on.
- Also run `tsc --noEmit` and the linter; both must be clean.
- The test setup stubs the jsdom gaps (ResizeObserver, matchMedia, pointer capture, scrollIntoView) so Radix, calendar and toast components render in Vitest.
- Date picker: a component test checks that month and weekday labels render in Indonesian and that the week starts on Monday.

## 11. Milestones and acceptance criteria

Complete in order. A milestone is done only when its criteria pass and its tests pass.

### M0: Setup

- Vite + React 19 + TS + Tailwind v4 + shadcn/ui project (alias, components.json, theme tokens, cn() helper, Button, Lucide icons), ESLint, Prettier, Vitest, Playwright configured; Supabase CLI initialized; `.env.example`; docs folder with `DECISIONS.md`, `PROGRESS.md`, `MVP_BACKLOG.md`; `AGENTS.md`.
- Deployed hello-world on the chosen host with SPA fallback working on deep links.
- **Done when:** a public URL loads; `npm test` and the lint and typecheck commands run green.

### M1: Auth and RBAC

- Migrations for `profiles`, the role enum, the sign-up trigger, and RLS on profiles.
- Login, signup and logout screens; session handling; role guards and the two route trees (placeholder home screens are fine), with the forms built from shadcn input, label, card and alert components.
- pgTAP tests for sign-up role, role escalation, profile policies.
- **Done when:** a new user signs up and lands on the client home; a seeded therapist lands on the therapist home; neither can open the other's routes; role escalation attempts fail.

### M2: Therapist side

- Migrations for `therapists` and `availability` with RLS.
- Profile editing screen; availability grid (7 by 10) that saves changes, using shadcn textarea, toggle and skeleton components.
- Seed script (therapists and availability part) and the first version of `docs/DEMO_SCRIPT.md` with credentials.
- **Done when:** a therapist edits their profile and toggles slots, and the changes persist after reload; another therapist cannot modify them (pgTAP).

### M3: Client booking

- Migration for `appointments` with RLS; functions `search_available_therapists` and `book_appointment`.
- Booking search, results, mock payment, confirmation screens (shadcn calendar and popover for the Indonesian date picker, plus card, badge, skeleton and alert); `PaymentProvider` and the mock.
- Time utils, with unit tests.
- **Done when:** a client can complete a booking in under 2 minutes; the booked slot disappears from search for that therapist; the race test shows exactly one winner; all section 10 tests for booking and search pass.

### M4: Lifecycle, notes, realtime

- Migration for `session_notes` and `complete_appointment`.
- `getAppointmentState`, the app clock and the simulate-time control (demo mode only).
- Client appointments list, therapist dashboard, calendar view, appointment detail, completion flow with the notes notice.
- Realtime subscriptions and the new-booking toast (shadcn sonner for toasts, badge and tabs for states and views, dialog for the completion confirmation).
- **Done when:** the full flow works end to end across two browser contexts: the therapist screen updates live when a client books; both sides show 'ongoing' after simulating time; the therapist completes with notes; the client sees the notes; all lifecycle and notes tests pass.

### M5: Demo readiness

- Complete seed data per 8.6; empty, loading and error states everywhere; copy review for Indonesian strings; mobile polish pass at 390px width; favicon and page title.
- Final `docs/DEMO_SCRIPT.md` including accounts, a recommended slot and a recovery plan if something fails.
- **Done when:** the demo script runs cleanly on a real phone and a laptop against the deployed build, with no console errors.

### M6: Hardening checks and handoff

- Re-verify every RLS policy against the roles matrix in section 5 (a pgTAP test per row).
- Confirm no secrets in the repo or bundle (search for the service role key), email confirmation off, `VITE_DEMO_MODE` set on the deployed demo.
- Write `docs/PROGRESS.md` summary: what is built, shortcuts taken, known issues, and the MVP backlog.
- **Done when:** the full test suite is green and the owner can run the demo from the deployed URL.

## 12. Demo script (the end-to-end acceptance test)

1. Sign up as a new client on a phone (Indonesian UI).
2. Pick tomorrow's date and the 10:00 slot; see at least 3 available therapists with service and price; pick one.
3. Pay with the mock payment; see the confirmation screen.
4. On a laptop logged in as that therapist, see the booking appear live with the toast.
5. Use simulate-time to jump into the slot; both devices show `Sedang berlangsung`.
6. As the therapist, confirm the treatment finished, write notes (the notice about the client reading them is visible), save.
7. As the client, open appointment history and read the notes. Past seeded appointments with notes are also visible.
8. Extra checks the owner may show: a slot with no therapists shows the empty state; the therapist edits availability and the change is reflected in search.

## 13. Definition of done (every task)

- Meets the section 4 scope and the relevant acceptance criteria; nothing out of scope was added.
- Tests for the change exist and the full relevant suite passes; `tsc --noEmit` and lint are clean.
- UI text is in Indonesian via `i18n/id.ts`; no hard-coded strings in components.
- No `Date.now()` or `new Date()` in feature code; all time goes through the app clock and time utils.
- No secrets committed; RLS verified for any new table or function.
- Decisions and shortcuts recorded in `docs/DECISIONS.md` or `docs/PROGRESS.md`.
- UI is built from `src/components/ui` (shadcn/ui) with the theme tokens and Lucide icons. Generated components are edited only for localization or theming, and each edit is logged in `docs/DECISIONS.md`.

## 14. Known prototype shortcuts (do not 'fix' these)

- Email confirmation off; no password reset.
- Payment always succeeds.
- No cancellation, no reschedule, no no-show handling, no auto-close.
- Notes cannot be edited.
- Demo-only simulate-time control.
- Fictional data only; no encryption-at-rest work, audit logging or legal review (these are mandatory for the MVP).
- Dark mode is not supported.
