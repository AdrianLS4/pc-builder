import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { CloudflareBindings } from './config.ts';

/**
 * Creates a stateless, per-request Supabase client for Cloudflare Workers.
 */
export function createSupabaseClient(
  env: CloudflareBindings,
  useServiceRole = false,
): SupabaseClient {
  const key = useServiceRole ? env.SUPABASE_SERVICE_ROLE_KEY : env.SUPABASE_ANON_KEY;
  return createClient(env.SUPABASE_URL, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}
