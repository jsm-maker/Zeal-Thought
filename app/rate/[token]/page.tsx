"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { StarRating } from "@/components/StarRating";
import { getOrCreateParticipantHash } from "@/lib/participant";
import {
  DEMO_ENGAGEMENT_PREVIEW,
  DEMO_RATED_RESPONSES,
  isDemoToken,
  loadDemoEngagement,
} from "@/lib/demo-data";

interface EngagementPreview {
  id: string;
  question: string;
  description: string | null;
}

interface RatedResponse {
  id: string;
  text: string;
  avg_rating: number;
  rating_count: number;
}

const PAGE_SIZE = 5;

export default function RatePage() {
  const { token } = useParams<{ token: string }>();
  const [engagement, setEngagement] = useState<EngagementPreview | null>(null);
  const [responses, setResponses] = useState<RatedResponse[]>([]);
  const [myRatings, setMyRatings] = useState<Record<string, number>>({});
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [error, setError] = useState<string | null>(null);
  const participantHash = getOrCreateParticipantHash();
  const demo = isDemoToken(token);

  useEffect(() => {
    if (demo) {
      const saved = loadDemoEngagement(token);
      setEngagement({
        id: "demo",
        question: saved?.question || DEMO_ENGAGEMENT_PREVIEW.question,
        description: saved?.description ?? DEMO_ENGAGEMENT_PREVIEW.description,
      });
      setResponses(DEMO_RATED_RESPONSES.map((r) => ({ ...r })));
      return;
    }

    let cancelled = false;

    async function load() {
      try {
        const inviteRes = await fetch(`/api/invite/${token}`);
        const inviteBody = await inviteRes.json();
        if (!inviteRes.ok) throw new Error(inviteBody.error ?? "This link is invalid.");
        if (cancelled) return;
        setEngagement(inviteBody.engagement);

        const responsesRes = await fetch(
          `/api/engagements/${inviteBody.engagement.id}/responses`
        );
        const responsesBody = await responsesRes.json();
        if (!responsesRes.ok) throw new Error(responsesBody.error ?? "Could not load responses.");
        if (!cancelled) setResponses(responsesBody.responses);
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : "Something went wrong.");
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [token, demo]);

  async function rate(responseId: string, stars: number) {
    setMyRatings((prev) => ({ ...prev, [responseId]: stars }));
    if (demo) return;
    try {
      const res = await fetch("/api/ratings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ response_id: responseId, participant_hash: participantHash, stars }),
      });
      const body = await res.json();
      if (res.ok) {
        setResponses((prev) =>
          prev.map((r) =>
            r.id === responseId
              ? { ...r, avg_rating: body.aggregate.avg_rating, rating_count: body.aggregate.rating_count }
              : r
          )
        );
      }
    } catch {
      // Rating is optimistic in the UI; a failed network call simply won't
      // update the aggregate — the participant can try the star again.
    }
  }

  if (error) {
    return (
      <main className="flex min-h-screen items-center justify-center px-6 text-center">
        <p className="text-neutral">{error}</p>
      </main>
    );
  }

  if (!engagement) {
    return (
      <main className="flex min-h-screen items-center justify-center px-6 text-center">
        <p className="text-neutral">Loading…</p>
      </main>
    );
  }

  const visible = responses.slice(0, visibleCount);

  return (
    <main className="mx-auto min-h-screen max-w-2xl px-4 py-10">
      <header className="mb-8 text-center">
        {demo && (
          <p className="mb-4 inline-block rounded-lg bg-yellow-50 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-yellow-800">
            Demo mode — nothing is saved
          </p>
        )}
        <h1 className="text-xl font-bold uppercase tracking-wide text-primary">
          Rate Ideas to Help Us Decide
        </h1>
        <p className="mt-2 text-neutral">{engagement.question}</p>
      </header>

      <div className="space-y-4">
        {visible.map((response, i) => (
          <div key={response.id} className="rounded-xl bg-card p-5 shadow-sm">
            <p className="mb-3 text-sm font-semibold text-neutral">Response {i + 1}</p>
            <p className="mb-4 text-primary">&ldquo;{response.text}&rdquo;</p>
            <div className="flex items-center justify-between">
              <StarRating
                value={myRatings[response.id] ?? 0}
                onChange={(stars) => rate(response.id, stars)}
              />
              <span className="text-sm text-neutral">
                avg: {response.avg_rating.toFixed(1)} ⭐ · {response.rating_count} rated
              </span>
            </div>
          </div>
        ))}
      </div>

      {visibleCount < responses.length && (
        <button
          onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
          className="mx-auto mt-8 block rounded-lg border border-accent px-6 py-2 font-semibold text-accent transition hover:bg-accent hover:text-white"
        >
          Show {Math.min(PAGE_SIZE, responses.length - visibleCount)} more
        </button>
      )}

      {responses.length === 0 && (
        <p className="text-center text-neutral">No responses to rate yet — check back soon.</p>
      )}
    </main>
  );
}
