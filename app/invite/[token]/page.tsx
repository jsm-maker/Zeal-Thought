"use client";

import { FormEvent, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { getOrCreateParticipantHash } from "@/lib/participant";
import { DEMO_ENGAGEMENT_PREVIEW, isDemoToken, loadDemoEngagement } from "@/lib/demo-data";

interface EngagementPreview {
  id: string;
  question: string;
  description: string | null;
  phase: string;
}

const MIN_LEN = 10;
const MAX_LEN = 500;

export default function InvitePage() {
  const { token } = useParams<{ token: string }>();
  const [engagement, setEngagement] = useState<EngagementPreview | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [text, setText] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const demo = isDemoToken(token);

  useEffect(() => {
    if (demo) {
      const saved = loadDemoEngagement(token);
      setEngagement({
        id: "demo",
        question: saved?.question || DEMO_ENGAGEMENT_PREVIEW.question,
        description: saved?.description ?? DEMO_ENGAGEMENT_PREVIEW.description,
        phase: saved?.phase ?? DEMO_ENGAGEMENT_PREVIEW.phase,
      });
      return;
    }

    let cancelled = false;

    async function load() {
      try {
        const res = await fetch(`/api/invite/${token}`);
        const body = await res.json();
        if (!res.ok) throw new Error(body.error ?? "This invite link is invalid.");
        if (!cancelled) setEngagement(body.engagement);
      } catch (err) {
        if (!cancelled) {
          setLoadError(err instanceof Error ? err.message : "This invite link is invalid.");
        }
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [token, demo]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitError(null);

    if (text.trim().length < MIN_LEN) {
      setSubmitError(`Please share at least ${MIN_LEN} characters.`);
      return;
    }

    if (demo) {
      setSubmitted(true);
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/responses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          invite_token: token,
          participant_hash: getOrCreateParticipantHash(),
          text: text.trim(),
        }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error ?? "Something went wrong. Please try again.");
      setSubmitted(true);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (loadError) {
    return (
      <main className="flex min-h-screen items-center justify-center px-6 text-center">
        <p className="text-neutral">{loadError}</p>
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

  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-10">
      <div className="w-full max-w-xl rounded-xl bg-card p-6 shadow-sm sm:p-10">
        {demo && (
          <p className="mb-4 rounded-lg bg-yellow-50 p-2 text-center text-xs font-semibold uppercase tracking-wide text-yellow-800">
            Demo mode — nothing is saved
          </p>
        )}
        <p className="mb-1 text-sm font-semibold uppercase tracking-wide text-accent">
          Your Voice Matters
        </p>
        <h1 className="mb-2 text-2xl font-bold text-primary">{engagement.question}</h1>
        {engagement.description && (
          <p className="mb-6 text-neutral">{engagement.description}</p>
        )}

        {submitted ? (
          <p className="rounded-lg bg-positive/10 p-4 text-positive">
            Thank you. Your voice has been recorded.
          </p>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <textarea
                value={text}
                onChange={(e) => setText(e.target.value.slice(0, MAX_LEN))}
                placeholder="Share your thoughts..."
                rows={6}
                maxLength={MAX_LEN}
                className="w-full rounded-lg border border-gray-300 bg-white p-4 text-primary focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/30"
              />
              <div className="mt-1 flex justify-between text-xs text-neutral">
                <span>Minimum {MIN_LEN} characters</span>
                <span>{text.length}/{MAX_LEN}</span>
              </div>
            </div>

            {submitError && <p className="text-sm text-negative">{submitError}</p>}

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-lg bg-accent py-3 font-semibold text-white transition hover:bg-primary disabled:opacity-50"
            >
              {submitting ? "Submitting…" : "Submit Your Response"}
            </button>

            <p className="text-center text-xs text-neutral">
              Your response is anonymous &amp; confidential.
            </p>
          </form>
        )}
      </div>
    </main>
  );
}
