import { NextRequest, NextResponse } from "next/server";
import { requireFacilitator } from "@/lib/api-auth";
import { requireSupabaseConfig } from "@/lib/supabase/server";

const STOPWORDS = new Set([
  "the", "a", "an", "and", "or", "but", "is", "are", "was", "were", "be",
  "to", "of", "in", "on", "for", "with", "that", "this", "it", "as", "at",
  "by", "we", "our", "us", "i", "they", "their", "them", "have", "has",
  "had", "not", "more", "need", "needs", "would", "could", "should", "so",
  "than", "very", "just", "also", "about", "into", "from", "there",
]);

// GET /api/engagements/[id]/analytics — full dashboard data.
// Auth + facilitator-ownership check.
export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const configError = requireSupabaseConfig();
  if (configError) return configError;

  const auth = await requireFacilitator(req);
  if (!auth) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { user, supabase } = auth;

  const { data: engagement, error: engagementError } = await supabase
    .from("engagements")
    .select("*")
    .eq("id", params.id)
    .single();

  if (engagementError || !engagement) {
    return NextResponse.json({ error: "Engagement not found" }, { status: 404 });
  }
  if (engagement.facilitator_id !== user.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { data: responses } = await supabase
    .from("responses")
    .select("id, text, sentiment, theme_id, ratings(stars)")
    .eq("engagement_id", params.id);

  const rows = responses ?? [];
  const totalResponses = rows.length;

  const allStars: number[] = rows.flatMap((r: any) =>
    (r.ratings ?? []).map((x: { stars: number }) => x.stars)
  );
  const avgRating =
    allStars.length > 0
      ? Number((allStars.reduce((a, b) => a + b, 0) / allStars.length).toFixed(2))
      : null;

  const completionRate = engagement.max_participants
    ? Number(((totalResponses / engagement.max_participants) * 100).toFixed(1))
    : null;

  const ratingDistribution: Record<1 | 2 | 3 | 4 | 5, number> = {
    1: 0, 2: 0, 3: 0, 4: 0, 5: 0,
  };
  for (const s of allStars) {
    if (s >= 1 && s <= 5) ratingDistribution[s as 1 | 2 | 3 | 4 | 5]++;
  }

  const sentimentBreakdown = { positive: 0, neutral: 0, negative: 0 };
  for (const r of rows) {
    const s = (r as any).sentiment as "positive" | "neutral" | "negative" | null;
    if (s && s in sentimentBreakdown) sentimentBreakdown[s]++;
  }

  const wordCounts = new Map<string, number>();
  for (const r of rows) {
    const words = ((r as any).text as string)
      .toLowerCase()
      .replace(/[^a-z0-9\s']/g, "")
      .split(/\s+/)
      .filter((w) => w.length > 2 && !STOPWORDS.has(w));
    for (const w of words) {
      wordCounts.set(w, (wordCounts.get(w) ?? 0) + 1);
    }
  }
  const wordCloud = Array.from(wordCounts.entries())
    .map(([word, count]) => ({ word, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 30);

  const { data: themes } = await supabase
    .from("themes")
    .select("*")
    .eq("engagement_id", params.id)
    .order("avg_rating", { ascending: false });

  return NextResponse.json({
    engagement,
    stats: {
      total_responses: totalResponses,
      avg_rating: avgRating,
      completion_rate: completionRate,
    },
    themes: themes ?? [],
    rating_distribution: ratingDistribution,
    sentiment_breakdown: sentimentBreakdown,
    word_cloud: wordCloud,
  });
}
