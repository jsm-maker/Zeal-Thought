import { NextRequest, NextResponse } from "next/server";
import { requireFacilitator } from "@/lib/api-auth";
import { requireSupabaseConfig } from "@/lib/supabase/server";

// GET /api/engagements — list the calling facilitator's engagements (auth).
export async function GET(req: NextRequest) {
  const configError = requireSupabaseConfig();
  if (configError) return configError;

  const auth = await requireFacilitator(req);
  if (!auth) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { user, supabase } = auth;

  const { data: engagements, error } = await supabase
    .from("engagements")
    .select("*")
    .eq("facilitator_id", user.id)
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: "Could not load engagements" }, { status: 500 });
  }

  const withStats = await Promise.all(
    (engagements ?? []).map(async (e) => {
      const { count } = await supabase
        .from("responses")
        .select("id", { count: "exact", head: true })
        .eq("engagement_id", e.id);

      const { data: ratingRows } = await supabase
        .from("ratings")
        .select("stars, responses!inner(engagement_id)")
        .eq("responses.engagement_id", e.id);

      const stars = (ratingRows ?? []).map((r: any) => r.stars as number);
      const avg_rating =
        stars.length > 0
          ? Number((stars.reduce((a, b) => a + b, 0) / stars.length).toFixed(2))
          : null;

      return { ...e, response_count: count ?? 0, avg_rating };
    })
  );

  return NextResponse.json({ engagements: withStats });
}

// POST /api/engagements — create a new engagement (auth).
export async function POST(req: NextRequest) {
  const configError = requireSupabaseConfig();
  if (configError) return configError;

  const auth = await requireFacilitator(req);
  if (!auth) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { user, supabase } = auth;

  const body = await req.json().catch(() => null);
  const { question, description, start_date, end_date, max_participants, phase } =
    body ?? {};

  if (!question || typeof question !== "string") {
    return NextResponse.json({ error: "Question is required" }, { status: 400 });
  }

  const { data, error } = await supabase
    .from("engagements")
    .insert({
      facilitator_id: user.id,
      question,
      description: description ?? null,
      start_date: start_date ?? null,
      end_date: end_date ?? null,
      max_participants: max_participants ?? null,
      phase: phase ?? "share",
    })
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: "Could not create engagement" }, { status: 500 });
  }

  return NextResponse.json({ engagement: data }, { status: 201 });
}
