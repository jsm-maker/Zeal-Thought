import { NextRequest } from "next/server";
import { createServerSupabase } from "@/lib/supabase/server";

/**
 * Resolves the calling facilitator from the request's Bearer token.
 * Returns null when the token is missing/invalid so routes can 401.
 */
export async function requireFacilitator(req: NextRequest) {
  const authHeader = req.headers.get("authorization") ?? "";
  const token = authHeader.replace(/^Bearer\s+/i, "");
  if (!token) return null;

  const supabase = createServerSupabase();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser(token);

  if (error || !user) return null;
  return { user, supabase };
}
