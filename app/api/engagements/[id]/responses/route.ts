import { NextRequest, NextResponse } from "next/server";
import { createServerSupabase, requireSupabaseConfig } from "@/lib/supabase/server";

// GET /api/engagements/[id]/responses — randomized responses with live
// aggregate ratings for the rating phase. No auth; response text only,
// never the author's participant_hash.
export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const configError = requireSupabaseConfig();
  if (configError) return configError;

  const supabase = createServerSupabase();

  const { data: responses, error } = await supabase
    .from("responses")
    .select("id, text, created_at, ratings(stars)")
    .eq("engagement_id", params.id);

  if (error) {
    return NextResponse.json({ error: "Could not load responses" }, { status: 500 });
  }

  const shaped = (responses ?? []).map((r: any) => {
    const stars: number[] = (r.ratings ?? []).map((x: { stars: number }) => x.stars);
    const rating_count = stars.length;
    const avg_rating =
      rating_count > 0
        ? Number((stars.reduce((a, b) => a + b, 0) / rating_count).toFixed(2))
        : 0;
    return {
      id: r.id,
      text: r.text,
      created_at: r.created_at,
      avg_rating,
      rating_count,
    };
  });

  // Fisher-Yates shuffle so rating order never hints at submission order.
  for (let i = shaped.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shaped[i], shaped[j]] = [shaped[j], shaped[i]];
  }

  return NextResponse.json({ responses: shaped });
}
