import { NextRequest, NextResponse } from "next/server";
import { createServerSupabase, requireSupabaseConfig } from "@/lib/supabase/server";

// GET /api/invite/[token] — fetch engagement by invite token. No auth:
// this is the public link participants open. Excludes facilitator_id.
export async function GET(
  req: NextRequest,
  { params }: { params: { token: string } }
) {
  const configError = requireSupabaseConfig();
  if (configError) return configError;

  const supabase = createServerSupabase();

  const { data, error } = await supabase
    .from("engagements")
    .select(
      "id, question, description, phase, start_date, end_date, invite_token"
    )
    .eq("invite_token", params.token)
    .single();

  if (error || !data) {
    return NextResponse.json({ error: "Engagement not found" }, { status: 404 });
  }

  return NextResponse.json({ engagement: data });
}
