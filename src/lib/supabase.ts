import { createClient } from '@supabase/supabase-js';
import { env } from './env';

// Only the anon key may ever be used here. The service role key must never reach the browser.
// Fallback values keep the app bootable (and tests runnable) when env vars are missing;
// env.isSupabaseConfigured tells the UI whether a real project is wired up.
export const supabase = createClient(
  env.supabaseUrl ?? 'http://127.0.0.1:54321',
  env.supabaseAnonKey ?? 'missing-anon-key',
);
