"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { getSupabase, isSupabaseConfigured } from "@/lib/supabase/client";
import { generateDemoInviteToken, saveDemoEngagement } from "@/lib/demo-data";

export default function CreateEngagementPage() {
  const router = useRouter();
  const configured = isSupabaseConfigured();
  const [question, setQuestion] = useState("");
  const [description, setDescription] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [maxParticipants, setMaxParticipants] = useState("");
  const [phase, setPhase] = useState<"share" | "rate" | "results">("share");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [inviteLink, setInviteLink] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    if (!configured) {
      const token = generateDemoInviteToken();
      saveDemoEngagement(token, { question, description: description || null, phase });
      const link = `${window.location.origin}/invite/${token}`;
      setInviteLink(link);
      await navigator.clipboard.writeText(link).catch(() => {});
      setSubmitting(false);
      return;
    }

    try {
      const { data: sessionData } = await getSupabase().auth.getSession();
      const token = sessionData.session?.access_token;
      if (!token) throw new Error("You must be signed in.");

      const res = await fetch("/api/engagements", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          question,
          description: description || undefined,
          start_date: startDate || undefined,
          end_date: endDate || undefined,
          max_participants: maxParticipants ? Number(maxParticipants) : undefined,
          phase,
        }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error ?? "Could not create engagement.");

      const link = `${window.location.origin}/invite/${body.engagement.invite_token}`;
      setInviteLink(link);
      await navigator.clipboard.writeText(link).catch(() => {});
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create engagement.");
    } finally {
      setSubmitting(false);
    }
  }

  if (inviteLink) {
    return (
      <main className="mx-auto min-h-screen max-w-lg px-4 py-16 text-center">
        <h1 className="mb-4 text-xl font-bold text-primary">Engagement created</h1>
        <p className="mb-2 text-neutral">Share this link with participants:</p>
        <p className="mb-6 break-all rounded-lg bg-card p-4 font-mono text-sm text-primary">
          {inviteLink}
        </p>
        <p className="mb-6 text-sm text-neutral">Copied to your clipboard.</p>
        <button
          onClick={() => router.push("/dashboard")}
          className="rounded-lg bg-accent px-6 py-3 font-semibold text-white transition hover:bg-primary"
        >
          Back to Dashboard
        </button>
      </main>
    );
  }

  return (
    <main className="mx-auto min-h-screen max-w-lg px-4 py-10">
      <h1 className="mb-6 text-xl font-bold text-primary">Create Engagement</h1>
      {!configured && (
        <p className="mb-4 rounded-lg bg-yellow-50 p-3 text-sm text-yellow-800">
          Demo mode — Supabase isn&apos;t connected yet, so this creates a sample
          invite link instead of a real one.
        </p>
      )}
      <form onSubmit={handleSubmit} className="space-y-4">
        <textarea
          required
          placeholder="Question (required)"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          rows={3}
          className="w-full rounded-lg border border-gray-300 p-3 focus:border-accent focus:outline-none"
        />
        <textarea
          placeholder="Description (optional)"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={2}
          className="w-full rounded-lg border border-gray-300 p-3 focus:border-accent focus:outline-none"
        />
        <div className="flex gap-3">
          <label className="flex-1 text-sm text-neutral">
            Start date
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="mt-1 w-full rounded-lg border border-gray-300 p-2 focus:border-accent focus:outline-none"
            />
          </label>
          <label className="flex-1 text-sm text-neutral">
            End date
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="mt-1 w-full rounded-lg border border-gray-300 p-2 focus:border-accent focus:outline-none"
            />
          </label>
        </div>
        <label className="block text-sm text-neutral">
          Max participants
          <input
            type="number"
            min={1}
            value={maxParticipants}
            onChange={(e) => setMaxParticipants(e.target.value)}
            className="mt-1 w-full rounded-lg border border-gray-300 p-2 focus:border-accent focus:outline-none"
          />
        </label>
        <fieldset className="text-sm text-neutral">
          <legend className="mb-1 font-semibold text-primary">Phase</legend>
          <div className="flex gap-4">
            {(["share", "rate", "results"] as const).map((p) => (
              <label key={p} className="flex items-center gap-1 capitalize">
                <input
                  type="radio"
                  name="phase"
                  value={p}
                  checked={phase === p}
                  onChange={() => setPhase(p)}
                />
                {p}
              </label>
            ))}
          </div>
        </fieldset>

        {error && <p className="text-sm text-negative">{error}</p>}

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-lg bg-accent py-3 font-semibold text-white transition hover:bg-primary disabled:opacity-50"
        >
          {submitting ? "Creating…" : "Create Engagement"}
        </button>
      </form>
    </main>
  );
}
