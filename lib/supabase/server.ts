import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

/**
 * Server-side client for API routes.
 * Uses the service role key when present so no-auth participant routes
 * (invite fetch, response/rating submission) can write past RLS while the
 * hashed participant id is still the only identifier ever stored.
 */
export function createServerSupabase() {
  return createClient(supabaseUrl, serviceRoleKey ?? supabaseAnonKey, {
    auth: { persistSession: false },
  });
}

/** Client that respects the caller's auth session (facilitator routes). */
export function createAuthedServerSupabase(accessToken: string) {
  return createClient(supabaseUrl, supabaseAnonKey, {
    global: { headers: { Authorization: `Bearer ${accessToken}` } },
    auth: { persistSession: false },
  });
}
