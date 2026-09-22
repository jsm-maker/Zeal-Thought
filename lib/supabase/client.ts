import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

// Browser / client-component Supabase client — anon key, RLS enforced.
// Not parametrized with a generated `Database` type yet: run
// `supabase gen types typescript` against the live project once the schema
// in supabase/migrations is applied, then pass that type here for full
// query typing. lib/types/index.ts's hand-written interfaces cover the
// shapes used elsewhere in the app.
export const supabase = createClient(supabaseUrl, supabaseAnonKey);
