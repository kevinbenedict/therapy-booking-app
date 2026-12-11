# Progress

## M0: Setup

**Built**
- Vite + React 19 + TypeScript (strict) + Tailwind v4, shadcn/ui (config, `cn()` helper, theme tokens, Button), Lucide icons, react-router-dom v6, supabase-js, date-fns / date-fns-tz
- ESLint (flat config, with the real-time-clock ban), Prettier, Vitest + Testing Library, Playwright (mobile and desktop projects)
- Pages: `/` (home), `/health` (status; also proves SPA deep links), not-found
- UI strings in `src/i18n/id.ts` (Indonesian)
- `.env.example`, `.nvmrc`, `.gitignore`, `vercel.json`, `public/_redirects`
- `AGENTS.md`, `README.md`, docs folder, placeholder `supabase/migrations` and `supabase/tests`

**Not yet verified / not done (needs a machine with network access)**
- `npx shadcn@latest add ...` has NOT been run; only a hand-written Button exists. Add the other components when a milestone needs them, and check `components.json` is accepted by the CLI.
- Generated shadcn components contain hard-coded English text; localize it to Indonesian as each is added.
- `npm install`, `npm run typecheck`, `npm run lint`, `npm test`, `npm run test:e2e` have NOT been run; the scaffold was written without registry access. Run them first and fix any dependency or version issues.
- `npx supabase init` not run (creates `supabase/config.toml`).
- `docs/SPEC.md` is a placeholder; export the spec doc into it.
- Not deployed. Deploy to Vercel or Cloudflare Pages, then open `/health` directly.

**Known issues**
- None known yet.

## M1: Auth and RBAC

**Built**
- Migration `20261208000000_m1_profiles_auth.sql`: `app_role` enum, `profiles`, RLS and explicit grants, `current_app_role()`, sign-up trigger (always `client`)
- pgTAP tests `supabase/tests/001_profiles_rls.test.sql` (20 assertions: sign-up role, role-escalation block, read/update/insert/delete rules, anon denied)
- Login and signup pages (email and password, Indonesian text, validation, error mapping), logout, session handling via `AuthProvider`
- Role guards (`RequireRole`, `PublicOnly`, `RootRedirect`) and two route trees with placeholder homes
- Unit and component tests (routes and redirects, forms, validation, error mapping, `AuthProvider` state machine); Playwright auth tests

**Not yet verified (needs a machine with network access and your Supabase project)**
- Nothing has been run: install, typecheck, lint, Vitest, pgTAP, Playwright, and `supabase db push`.
- `supabase db push` has not been applied to the hosted project.
- Email confirmation must be switched off in the Dashboard.
- A test therapist must be created with the SQL snippet in the README.

**Known risks and limits**
- Hosted Supabase may reject sign-ups on reserved or non-resolving email domains (`example.com`, `.test`). If so, change the e2e domain now and the seed domain in M2.
- The e2e sign-up test creates real users in the hosted project each run.
- `input`, `label`, `card`, `alert` are hand-written stand-ins for the shadcn versions.
- Therapist visibility of client profiles is deferred to M3 (see DECISIONS).

## M2: Therapist side

**Built**
- Migration `20261210000000_m2_therapists_availability.sql` (tables, RLS, grants) and pgTAP `002_therapists_availability_rls.test.sql`
- `/therapist/profile` and `/therapist/availability` with loading, empty and error states
- Seed (5 therapists, 3 clients, availability) and `docs/DEMO_SCRIPT.md` v1
- Component tests (availability, profile), seed-data test, e2e persistence test

**Skipped (later milestones)**
- Seed: past appointments with notes and upcoming bookings (M5)

**Known issues**
- Indonesian copy needs review by a native speaker.
- Leaving a page with unsaved changes discards them without a warning.

## M3: Client booking

**Built**
- Migration `20261211000000_m3_appointments_booking.sql`: `appointments` + RLS (read-only for users), deferred profiles policy (therapist reads clients on their appointments), `search_available_therapists`, `book_appointment`
- pgTAP `003_appointments_booking.test.sql` (37 assertions: RLS, direct writes, booking and search rules, profiles clause, anon)
- Screens `/app`, `/app/results`, `/app/pay`, `/app/confirmation/:id`; `PaymentProvider` + mock; time utils; clock core
- Unit, component and e2e (race) tests

**Skipped (later milestones)**
- Simulate-time control and 30-second tick (M4); appointment list (M4)

**Known issues**
- Indonesian copy needs review by a native speaker.
- `calendar`, `popover`, `badge` are hand-written stand-ins (see DECISIONS).
- The race e2e leaves a far-future appointment behind on every run.

## M4: Lifecycle, notes, realtime

**Built**
- Migration `20261212000000_m4_session_notes_realtime.sql` (`session_notes` + RLS, `complete_appointment`, Realtime on `appointments`) and pgTAP `004` (25 assertions)
- `/app/appointments`, therapist dashboard, `/therapist/calendar`, `/therapist/appointments/:id` with completion
- `getAppointmentState`, 30-second tick, demo clock control, live updates and new-booking toast
- Unit, component and demo-script e2e tests

**Skipped (M5)**
- Seed: past appointments with notes and upcoming bookings

**Known issues**
- Indonesian copy needs review by a native speaker.
- `button` sizes (36/40px) and calendar day cells (32px) are below 44px again, apparently after a shadcn overwrite; fix before the demo.
- M5: seeded upcoming bookings of the main therapist should be later than the demo slot, or "next appointment" jumps to them first.
- The e2e tests leave far-future appointments and test users behind.

## M5: Demo readiness

**Built**
- Full seed: 4 completed past sessions with notes, 3 upcoming bookings (2 for the main therapist, later than the demo slot); re-running replaces the demo therapists' appointments, so no duplicates
- `npm run seed:check` (runs the seed twice and compares counts); unit test for the seed plan (valid slots, matches availability, no clashes)
- Tap targets of 44px or more on buttons, toggles, tabs and calendar days; favicon (`public/favicon.svg`); copy fixes
- Final `docs/DEMO_SCRIPT.md` (accounts, recommended slots, steps, recovery plan); e2e `seeded-history.spec.ts`

**Skipped**
- Per-route page titles (static title only)

**Known issues**
- Indonesian copy still needs review by a native speaker.
- Not run here: typecheck, lint, Vitest, e2e, `seed:check` and the phone and laptop run on the deployed build are yours to do.
- Running e2e against the demo project leaves test data; re-run `npm run seed` afterwards.

## M6: Hardening checks and handoff

**Built**
- `supabase/tests/005_roles_matrix.test.sql` (57 assertions): one per cell of the section 5 matrix for client, therapist and anon (including two clients and two therapists, so "never other users' data" is tested both ways)
- `supabase/tests/006_security_audit.test.sql` (16 assertions): RLS and a policy on every `public` table, no anon table privileges, no direct writes on `appointments` and `session_notes`, role column not updatable, every `security definer` function sets `search_path = public`, is not executable by anon, checks `auth.uid()` and role, only the three spec functions exist, Realtime publishes only `appointments`
- `npm run audit` (`scripts/audit.ts`): secret scan of repo, `dist/` and (with `AUDIT_URL` in `.env.local`) the deployed bundle; `.env` ignored; only `scripts/` reads the service role key; email confirmation off (live sign-up returns a session); sign-up metadata role ignored; role update blocked through the API
- No application code, migration or policy changed

**Before you sign off (your checks)**
1. `npm run test:db` (expect 001 to 006 green: 20 + 24 + 37 + 25 + 57 + 16 assertions)
2. `npm run build`, then `npm run audit` (add `AUDIT_URL` for the deployed bundle)
3. Dashboard: Authentication > Providers > Email > "Confirm email" is off (the audit also proves this)
4. Host environment: `VITE_DEMO_MODE=true`, no `SUPABASE_SERVICE_ROLE_KEY` set on the host. Log in on the deployed URL and check the clock button shows
5. `npm run test:all`, then `npm run seed`, then the demo script once on the phone and laptop

**Summary of the prototype**
- Built: email/password auth with client and therapist roles enforced by RLS; therapist profile and weekly availability; client booking (search, mock payment, confirmation) with race-safe double-booking protection; appointment lifecycle derived from the app clock; therapist completion with notes readable by both sides; live updates; demo clock control; full seed and demo script with recovery plan
- Shortcuts (deliberate): email confirmation off, no password reset; payment always succeeds; no cancel, reschedule, no-show or auto-close; notes cannot be edited; simulate-time exists only in the browser (the server does not check time on completion); fictional data only, no encryption-at-rest, audit logging or legal review; no dark mode; shadcn stand-ins edited by hand (see DECISIONS)
- Known issues: Indonesian copy needs review by a native speaker; unsaved changes on profile and availability are discarded without warning; e2e runs leave test users and far-future appointments (re-run `npm run seed`); a client can book two therapists at the same hour; page title is static; the pgTAP suite runs against the dev project, so keep the `pgtap` extension off in production
- MVP backlog: `docs/MVP_BACKLOG.md`

**Not run here:** nothing (pgTAP, audit, typecheck, lint, Vitest, e2e). I only had the code, so the 57 + 16 assertion counts are from the file contents; if `plan()` mismatches, tell me the output.
