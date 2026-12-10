# Therapy Booking App (prototype)

React 19 + Vite + TypeScript front end (Tailwind v4, shadcn/ui, React Router) with a Supabase backend. See `docs/SPEC.md` for the full build spec and `AGENTS.md` for working rules.

## Quick start
```bash
nvm use                      # Node 22 (see .nvmrc)
npm install
npx playwright install chromium
cp .env.example .env.local   # then fill in the Supabase values
npm run dev
```

## UI components (shadcn/ui)
Config is in `components.json`; theme tokens are at the top of `src/index.css`. Add components as milestones need them:
```bash
npx shadcn@latest add input label textarea card badge calendar popover sonner skeleton alert tabs dialog
```
Generated files land in `src/components/ui`. After adding, localize any built-in English text (see `AGENTS.md`).

## Supabase hosted project (M1 onwards)
1. **Environment values** (copy into `.env.local`; see `.env.example` for comments):
   - `VITE_SUPABASE_URL`: the Project URL, like `https://<project-ref>.supabase.co` (Dashboard: Connect dialog, or Settings > API). Origin only, no path.
   - `VITE_SUPABASE_ANON_KEY`: the **publishable key** (`sb_publishable_...`) from Settings > API Keys. The legacy `anon` key also works. This one is safe in the browser.
   - `SUPABASE_SERVICE_ROLE_KEY`: the **secret key** (`sb_secret_...`) from Settings > API Keys (or the legacy `service_role` key). Used only by the seed script in M2. Never put it in a `VITE_` variable, in the repo, or in the hosting environment.
   - Older projects may show a "Create new API keys" button; creating them does not break the legacy keys.
2. **Turn off email confirmation** (Dashboard: Authentication, Sign In / Providers, Email, disable "Confirm email"). While it is on, sign-up shows an error because no session is returned.
3. **Apply the migrations:**
   ```bash
   npx supabase login
   npx supabase link --project-ref <project-ref>
   npx supabase db push
   ```
4. **Seed the demo accounts** (after `db push`; safe to re-run): `npm run seed`. Accounts are listed in `docs/DEMO_SCRIPT.md`.
   You can point `E2E_THERAPIST_EMAIL` / `E2E_THERAPIST_PASSWORD` at one of them.
   Manual alternative, **creating a test therapist** by hand: (therapists cannot be created from the app): sign up in the app, then run in the Dashboard SQL editor:
   ```sql
   update public.profiles set role = 'therapist'
   where id = (select id from auth.users where email = 'the-email-you-signed-up-with');
   ```
   Put that email and password in `E2E_THERAPIST_EMAIL` / `E2E_THERAPIST_PASSWORD` if you want the therapist e2e test to run.
5. **Database tests (pgTAP)** need Docker (the CLI runs `pg_prove` in a container) and the pgtap extension on the project. Enable it once: `create extension if not exists pgtap with schema extensions;` in the Dashboard SQL editor of the dev project. Then run `npm run test:db`; change the script to `supabase test db --remote` (or `--linked`) to test the hosted project. Remote runs log in as the temporary role `cli_login_postgres`, so test files start with `set local role postgres;` and use it (not `reset role`) to switch back. Tests roll back, so no data is left behind. Keep pgtap off in production.

Note: hosted Supabase may reject throwaway addresses on reserved domains such as `example.com` or `.test` at sign-up. The e2e sign-up test uses `E2E_EMAIL_DOMAIN` (default `mailinator.com`). The M2 seed uses `@demo.test` emails; if the hosted project rejects them, change the domain.

## Supabase (local)
Requires Docker.
```bash
npx supabase init            # creates supabase/config.toml (first time only)
npx supabase start           # prints the local API URL and anon key
```
Put the URL and anon key into `.env.local`. Migrations go in `supabase/migrations/`, pgTAP tests in `supabase/tests/`.
If Docker is unavailable, create a dedicated dev project on supabase.com and use its URL and anon key instead.

## Checks
```bash
npm run typecheck && npm run lint && npm test && npm run test:e2e
```

## Deploying (Vercel or Cloudflare Pages)
- Build command: `npm run build`; output directory: `dist`
- Set `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` and `VITE_DEMO_MODE` in the host's environment settings. Never set the service role key there.
- SPA fallback is already configured for both hosts. Delete the file you do not need: `vercel.json` (Vercel) or `public/_redirects` (Cloudflare).
- After deploying, open `<your-url>/health` directly. It should show the status page, which proves deep links work.
- Optionally run the smoke test against the deployed URL: `PLAYWRIGHT_BASE_URL` is not wired up yet; change `baseURL` in `playwright.config.ts` temporarily.
