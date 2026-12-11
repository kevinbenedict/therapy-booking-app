// M6 hardening audit, run locally by the owner: `npm run audit`.
// 1. Repo (and dist/, if built) contain no service role / secret key.
// 2. .env files are git-ignored and front-end code never reads the service role key.
// 3. Optional: set AUDIT_URL to the deployed URL to scan its JavaScript bundle too.
// 4. Email confirmation is off: a throwaway sign-up must return a session at once.
// Needs .env.local (VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY).
// Prints PASS / FAIL lines and exits 1 on any FAIL. Never prints a key value.
import { createClient } from '@supabase/supabase-js';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

type Result = { ok: boolean; name: string; detail?: string };
const results: Result[] = [];
const check = (ok: boolean, name: string, detail?: string) => results.push({ ok, name, detail });

const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY ?? '';
const url = process.env.VITE_SUPABASE_URL;
const anonKey = process.env.VITE_SUPABASE_ANON_KEY;
const emailDomain = process.env.E2E_EMAIL_DOMAIN || 'mailinator.com';

// ---- secret detection -------------------------------------------------------------------

const SECRET_PREFIX = /sb_secret_[A-Za-z0-9_-]{16,}/;
const JWT = /eyJ[A-Za-z0-9_-]{10,}\.([A-Za-z0-9_-]{10,})\.[A-Za-z0-9_-]{10,}/g;

function isServiceJwt(payload: string): boolean {
  try {
    const json = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as { role?: string };
    return json.role === 'service_role';
  } catch {
    return false;
  }
}

/** Returns a short description of the first secret found in `text`, or null. */
function findSecret(text: string): string | null {
  if (serviceKey.length >= 20 && text.includes(serviceKey)) return 'the exact service role key from .env.local';
  if (SECRET_PREFIX.test(text)) return 'a value shaped like an sb_secret_ key';
  for (const m of text.matchAll(JWT)) if (m[1] !== undefined && isServiceJwt(m[1])) return 'a JWT whose role is service_role';
  return null;
}

// ---- repo scan --------------------------------------------------------------------------

const SKIP_DIRS = new Set(['node_modules', '.git', 'playwright-report', 'test-results', 'coverage', '.temp']);
const SKIP_FILES = new Set(['.env', '.env.local', 'package-lock.json']);

function* walk(dir: string): Generator<string> {
  for (const entry of readdirSync(dir)) {
    if (SKIP_DIRS.has(entry)) continue;
    const full = join(dir, entry);
    const stat = statSync(full);
    if (stat.isDirectory()) yield* walk(full);
    else if (stat.size < 5_000_000 && !SKIP_FILES.has(entry) && !/\.env\..*\.local$/.test(entry)) yield full;
  }
}

function scanTree(root: string): string[] {
  const hits: string[] = [];
  for (const file of walk(root)) {
    let text: string;
    try {
      text = readFileSync(file, 'utf8');
    } catch {
      continue;
    }
    const found = findSecret(text);
    if (found) hits.push(`${relative(process.cwd(), file)}: ${found}`);
  }
  return hits;
}

const repoHits = scanTree('.');
check(repoHits.length === 0, 'No secret key in the repo files (dist/ included if built)', repoHits.join('\n    '));

// Front-end code must never mention the service role key name.
const frontendHits: string[] = [];
for (const root of ['src', 'index.html', 'vite.config.ts']) {
  try {
    const files = statSync(root).isDirectory() ? [...walk(root)] : [root];
    for (const f of files) {
      if (/SERVICE_ROLE|service_role|sb_secret/.test(readFileSync(f, 'utf8'))) frontendHits.push(f);
    }
  } catch {
    // path does not exist
  }
}
check(frontendHits.length === 0, 'Front-end code never references the service role key', frontendHits.join(', '));

// .env files are ignored by git.
const gitignore = (() => {
  try {
    return readFileSync('.gitignore', 'utf8').split(/\r?\n/).map((l) => l.trim());
  } catch {
    return [];
  }
})();
check(
  gitignore.includes('.env') && gitignore.includes('.env.local'),
  '.env and .env.local are git-ignored',
);

// Only the seed scripts read the service role key.
const readers = [...walk('.')]
  .filter((f) => /\.(ts|tsx|js|jsx|mjs|cjs|json)$/.test(f))
  .filter((f) => /SUPABASE_SERVICE_ROLE_KEY/.test(readFileSync(f, 'utf8')))
  .map((f) => relative(process.cwd(), f).replaceAll('\\', '/'))
  .filter((f) => !f.startsWith('scripts/') && !f.endsWith('package.json'));
check(readers.length === 0, 'Only files under scripts/ read SUPABASE_SERVICE_ROLE_KEY', readers.join(', '));

// ---- deployed bundle (optional) ---------------------------------------------------------

const deployed = (process.env.AUDIT_URL || undefined)?.replace(/\/$/, '');
if (deployed) {
  try {
    const html = await (await fetch(deployed)).text();
    const assets = [...html.matchAll(/(?:src|href)="(\/assets\/[^"]+\.js)"/g)].map((m) => m[1]);
    const bodies = await Promise.all(assets.map(async (a) => (await fetch(deployed + a)).text()));
    const bundleHit = bodies.map(findSecret).find(Boolean);
    check(assets.length > 0, `Deployed page references JavaScript assets (${assets.length})`);
    check(!bundleHit, 'Deployed bundle contains no secret key', bundleHit ?? undefined);
    const spa = await fetch(`${deployed}/login`);
    check(spa.ok, 'Deployed deep link /login loads (SPA fallback)', `HTTP ${spa.status}`);
  } catch (e) {
    check(false, 'Deployed URL could be scanned', e instanceof Error ? e.message : String(e));
  }
} else {
  console.log('Skipping the deployed bundle scan (set AUDIT_URL in .env.local to include it).');
}

// ---- email confirmation -----------------------------------------------------------------

if (url && anonKey) {
  const anon = createClient(url, anonKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const email = `audit-${Math.random().toString(36).slice(2, 10)}@${emailDomain}`;
  const { data, error } = await anon.auth.signUp({
    email,
    password: 'AuditTest-2026!',
    options: { data: { name: 'Audit Check', role: 'therapist' } },
  });
  if (error) {
    check(false, 'Sign-up works for the email-confirmation check', error.message);
  } else {
    check(Boolean(data.session), 'Email confirmation is off (sign-up returned a session immediately)');
    // A role sent in sign-up metadata must be ignored (spec section 7).
    if (data.session) {
      const { data: profile } = await anon.from('profiles').select('role').eq('id', data.user?.id ?? '').single();
      check(profile?.role === 'client', 'Sign-up with role=therapist metadata still creates a client');
      const { error: escalate } = await anon.from('profiles').update({ role: 'therapist' }).eq('id', data.user?.id ?? '');
      check(Boolean(escalate), 'A client cannot update their own role through the API');
      await anon.auth.signOut();
    }
  }
} else {
  check(false, 'VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY are set in .env.local');
}

// ---- report -----------------------------------------------------------------------------

for (const r of results) {
  console.log(`${r.ok ? 'PASS' : 'FAIL'}  ${r.name}${!r.ok && r.detail ? `\n    ${r.detail}` : ''}`);
}
console.log(
  '\nManual checks that no script can do: VITE_DEMO_MODE=true on the host (the clock button shows after login),',
  'and the pgTAP suite (npm run test:db).',
);
console.log('The email check leaves one throwaway user in the project; re-run `npm run seed` or ignore it.');
process.exit(results.every((r) => r.ok) ? 0 : 1);
