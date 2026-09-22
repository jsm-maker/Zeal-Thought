import { NextRequest, NextResponse } from "next/server";
import { createServerSupabase, requireSupabaseConfig } from "@/lib/supabase/server";

// POST /api/ratings — save (or update) a participant's star rating for a
// response. No auth. One rating per (response, participant_hash).
export async function POST(req: NextRequest) {
  const configError = requireSupabaseConfig();
  if (configError) return configError;

  const body = await req.json().catch(() => null);
  const { response_id, participant_hash, stars } = body ?? {};

  if (!response_id || !participant_hash || typeof stars !== "number") {
    return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
  }
  if (stars < 1 || stars > 5) {
    return NextResponse.json({ error: "Stars must be between 1 and 5" }, { status: 400 });
  }

  const supabase = createServerSupabase();

  const { data, error } = await supabase
    .from("ratings")
    .upsert(
      { response_id, participant_hash, stars },
      { onConflict: "response_id,participant_hash" }
    )
    .select("id, stars")
    .single();

  if (error) {
    return NextResponse.json({ error: "Could not save rating" }, { status: 500 });
  }

  const { data: agg } = await supabase
    .from("ratings")
    .select("stars")
    .eq("response_id", response_id);

  const count = agg?.length ?? 0;
  const avg = count > 0 ? agg!.reduce((sum, r) => sum + r.stars, 0) / count : 0;

  return NextResponse.json({
    rating: data,
    aggregate: { avg_rating: Number(avg.toFixed(2)), rating_count: count },
  });
}
