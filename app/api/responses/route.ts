import { NextRequest, NextResponse } from "next/server";
import { createServerSupabase, requireSupabaseConfig } from "@/lib/supabase/server";

// POST /api/responses — save a participant's response. No auth: identified
// only by a client-generated participant_hash, never PII.
export async function POST(req: NextRequest) {
  const configError = requireSupabaseConfig();
  if (configError) return configError;

  const body = await req.json().catch(() => null);
  const { invite_token, participant_hash, text } = body ?? {};

  if (!invite_token || !participant_hash || typeof text !== "string") {
    return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
  }
  if (text.trim().length < 10 || text.length > 500) {
    return NextResponse.json(
      { error: "Response must be between 10 and 500 characters" },
      { status: 400 }
    );
  }

  const supabase = createServerSupabase();

  const { data: engagement, error: engagementError } = await supabase
    .from("engagements")
    .select("id, phase")
    .eq("invite_token", invite_token)
    .single();

  if (engagementError || !engagement) {
    return NextResponse.json({ error: "Engagement not found" }, { status: 404 });
  }
  if (engagement.phase !== "share") {
    return NextResponse.json(
      { error: "This engagement is no longer accepting responses" },
      { status: 409 }
    );
  }

  const { data, error } = await supabase
    .from("responses")
    .insert({
      engagement_id: engagement.id,
      participant_hash,
      text: text.trim(),
    })
    .select("id, created_at")
    .single();

  if (error) {
    return NextResponse.json({ error: "Could not save response" }, { status: 500 });
  }

  return NextResponse.json({ response: data }, { status: 201 });
}
