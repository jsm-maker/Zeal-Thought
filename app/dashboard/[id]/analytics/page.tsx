"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { getSupabase, isSupabaseConfigured } from "@/lib/supabase/client";
import { DEMO_ANALYTICS_BY_ID, DEMO_ENGAGEMENT_ID } from "@/lib/demo-data";
import type { AnalyticsPayload } from "@/types";

export default function AnalyticsPage() {
  const { id } = useParams<{ id: string }>();
  const configured = isSupabaseConfigured();
  const [data, setData] = useState<AnalyticsPayload | null>(
    configured ? null : DEMO_ANALYTICS_BY_ID[id] ?? DEMO_ANALYTICS_BY_ID[DEMO_ENGAGEMENT_ID]
  );
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!configured) return;

    let cancelled = false;

    async function load() {
      try {
        const { data: sessionData } = await getSupabase().auth.getSession();
        const token = sessionData.session?.access_token;
        if (!token) {
          setError("You must be signed in as the facilitator to view this dashboard.");
          return;
        }

        const res = await fetch(`/api/engagements/${id}/analytics`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const body = await res.json();
        if (!res.ok) throw new Error(body.error ?? "Could not load analytics.");
        if (!cancelled) setData(body);
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : "Could not load analytics.");
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [id, configured]);

  function exportCsv() {
    if (!data) return;
    const rows = [
      ["metric", "value"],
      ["total_responses", String(data.stats.total_responses)],
      ["avg_rating", String(data.stats.avg_rating ?? "")],
      ["completion_rate", String(data.stats.completion_rate ?? "")],
      ...data.themes.map((t) => [`theme:${t.label}`, String(t.avg_rating ?? "")]),
    ];
    const csv = rows.map((r) => r.map((v) => `"${v.replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "collective-voice-analytics.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  if (error) {
    return (
      <main className="flex min-h-screen items-center justify-center px-6 text-center">
        <p className="text-neutral">{error}</p>
      </main>
    );
  }

  if (!data) {
    return (
      <main className="flex min-h-screen items-center justify-center">
        <p className="text-neutral">Loading…</p>
      </main>
    );
  }

  const distributionData = [5, 4, 3, 2, 1].map((star) => ({
    star: `${star}⭐`,
    count: data.rating_distribution[star as 1 | 2 | 3 | 4 | 5],
  }));

  const totalSentiment =
    data.sentiment_breakdown.positive +
    data.sentiment_breakdown.neutral +
    data.sentiment_breakdown.negative;
  const pct = (n: number) => (totalSentiment > 0 ? Math.round((n / totalSentiment) * 100) : 0);

  return (
    <main className="mx-auto min-h-screen max-w-4xl px-4 py-8">
      <header className="mb-6">
        {!configured && (
          <p className="mb-3 inline-block rounded-full bg-yellow-50 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-yellow-800">
            Demo mode — sample data
          </p>
        )}
        <h1 className="text-lg font-bold text-primary">COLLECTIVE VOICE | Dashboard</h1>
        <p className="mt-1 text-neutral">{data.engagement.question}</p>
        <p className="mt-1 text-sm uppercase tracking-wide text-accent">
          Phase: {data.engagement.phase} · Status: {data.stats.total_responses} Responses
          {data.stats.avg_rating != null && ` · Avg: ${data.stats.avg_rating.toFixed(1)}⭐`}
        </p>
      </header>

      <section className="mb-8">
        <h2 className="mb-3 font-semibold text-primary">Top Themes (Ranked by Rating)</h2>
        <div className="space-y-3">
          {data.themes.map((theme, i) => (
            <div key={theme.id} className="rounded-xl bg-card p-4 shadow-sm">
              <p className="font-semibold text-primary">
                {i + 1}. {theme.label}
              </p>
              <p className="text-sm text-neutral">
                {theme.avg_rating != null ? `${theme.avg_rating.toFixed(1)} avg` : "—"} ·{" "}
                {theme.response_count} responses
              </p>
              {theme.description && <p className="mt-1 text-sm text-primary">{theme.description}</p>}
            </div>
          ))}
          {data.themes.length === 0 && (
            <p className="text-sm text-neutral">No themes have been clustered yet.</p>
          )}
        </div>
      </section>

      <section className="mb-8 grid grid-cols-1 gap-6 sm:grid-cols-2">
        <div>
          <h2 className="mb-3 font-semibold text-primary">Rating Distribution</h2>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={distributionData}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="star" stroke="#6B7280" fontSize={12} />
              <YAxis stroke="#6B7280" fontSize={12} allowDecimals={false} />
              <Tooltip />
              <Bar dataKey="count" fill="#0066CC" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div>
          <h2 className="mb-3 font-semibold text-primary">Sentiment</h2>
          <div className="space-y-2">
            <SentimentBar label="Positive" color="bg-positive" percent={pct(data.sentiment_breakdown.positive)} />
            <SentimentBar label="Neutral" color="bg-neutral" percent={pct(data.sentiment_breakdown.neutral)} />
            <SentimentBar label="Negative" color="bg-negative" percent={pct(data.sentiment_breakdown.negative)} />
          </div>
        </div>
      </section>

      <section className="mb-8">
        <h2 className="mb-3 font-semibold text-primary">Common Words</h2>
        <div className="flex flex-wrap gap-2">
          {data.word_cloud.map(({ word, count }) => (
            <span
              key={word}
              className="rounded-full bg-card px-3 py-1 text-primary"
              style={{ fontSize: `${Math.min(1.6, 0.8 + count / 10)}rem` }}
            >
              {word}
            </span>
          ))}
          {data.word_cloud.length === 0 && <p className="text-sm text-neutral">Not enough data yet.</p>}
        </div>
      </section>

      <div className="flex gap-3">
        <button
          onClick={exportCsv}
          className="rounded-lg border border-accent px-4 py-2 text-sm font-semibold text-accent transition hover:bg-accent hover:text-white"
        >
          Export CSV
        </button>
        <button
          onClick={() => window.print()}
          className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-semibold text-neutral transition hover:border-primary hover:text-primary"
        >
          Export PDF
        </button>
      </div>
    </main>
  );
}

function SentimentBar({ label, color, percent }: { label: string; color: string; percent: number }) {
  return (
    <div>
      <div className="mb-1 flex justify-between text-sm text-neutral">
        <span>{label}</span>
        <span>{percent}%</span>
      </div>
      <div className="h-2 w-full rounded-full bg-gray-200">
        <div className={`h-2 rounded-full ${color}`} style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}
