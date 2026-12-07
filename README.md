# Therapy Booking App (prototype)

React + Vite + TypeScript front end with a Supabase backend. See `docs/SPEC.md` for the full build spec and `AGENTS.md` for working rules.

## Quick start
```bash
nvm use                      # Node 22 (see .nvmrc)
npm install
npx playwright install chromium
cp .env.example .env.local   # then fill in the Supabase values
npm run dev
```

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
