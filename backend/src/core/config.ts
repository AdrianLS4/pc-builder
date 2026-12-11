/**
 * Cloudflare Worker Environment Bindings.
 * Passed per-request via Hono Context `c.env`.
 */
export interface CloudflareBindings {
  readonly ENVIRONMENT: 'development' | 'production';
  readonly SUPABASE_URL: string;
  readonly SUPABASE_ANON_KEY: string;
  readonly SUPABASE_SERVICE_ROLE_KEY: string;
  readonly SUPABASE_JWT_SECRET: string;
  readonly GEMINI_API_KEY: string;
}
