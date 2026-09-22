import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// Browser / client-component Supabase client — anon key, RLS enforced.
// Lazily constructed on first call rather than at module scope: Next
// evaluates client-component modules during static prerendering, and
// `createClient` throws immediately on an empty/invalid URL (e.g. when
// env vars are configured but not yet filled in), which would otherwise
// crash the entire production build.
// Not parametrized with a generated `Database` type yet: run
// `supabase gen types typescript` against the live project once the schema
// in supabase/migrations is applied, then pass that type here for full
// query typing. lib/types/index.ts's hand-written interfaces cover the
// shapes used elsewhere in the app.
let client: SupabaseClient | null = null;

export function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
}

export function getSupabase(): SupabaseClient {
  if (!client) {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!url || !anonKey) {
      throw new Error(
        "Supabase is not configured: set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY."
      );
    }
    client = createClient(url, anonKey);
  }
  return client;
}
