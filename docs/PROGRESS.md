# Progress

## M0: Setup

**Built**
- Vite + React 18 + TypeScript (strict) + Tailwind v3, react-router-dom, supabase-js, date-fns / date-fns-tz
- ESLint (flat config, with the real-time-clock ban), Prettier, Vitest + Testing Library, Playwright (mobile and desktop projects)
- Pages: `/` (home), `/health` (status; also proves SPA deep links), not-found
- UI strings in `src/i18n/id.ts` (Indonesian)
- `.env.example`, `.nvmrc`, `.gitignore`, `vercel.json`, `public/_redirects`
- `AGENTS.md`, `README.md`, docs folder, placeholder `supabase/migrations` and `supabase/tests`

**Not yet verified / not done (needs a machine with network access)**
- `npm install`, `npm run typecheck`, `npm run lint`, `npm test`, `npm run test:e2e` have NOT been run; the scaffold was written without registry access. Run them first and fix any dependency or version issues.
- `npx supabase init` not run (creates `supabase/config.toml`).
- `docs/SPEC.md` is a placeholder; export the spec doc into it.
- Not deployed. Deploy to Vercel or Cloudflare Pages, then open `/health` directly.

**Known issues**
- None known yet.
