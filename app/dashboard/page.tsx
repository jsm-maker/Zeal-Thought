"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { getSupabase, isSupabaseConfigured } from "@/lib/supabase/client";
import type { EngagementSummary } from "@/types";

const NOT_CONFIGURED_MESSAGE =
  "Supabase isn't connected yet — set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY on this deployment to enable login.";

export default function DashboardPage() {
  const configured = isSupabaseConfigured();
  const [sessionEmail, setSessionEmail] = useState<string | null | undefined>(undefined);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loggingIn, setLoggingIn] = useState(false);
  const [engagements, setEngagements] = useState<EngagementSummary[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    if (!configured) {
      setSessionEmail(null);
      return;
    }
    const supabase = getSupabase();
    supabase.auth.getSession().then(({ data }) => {
      setSessionEmail(data.session?.user.email ?? null);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      setSessionEmail(session?.user.email ?? null);
    });
    return () => sub.subscription.unsubscribe();
  }, [configured]);

  useEffect(() => {
    if (!sessionEmail) return;
    loadEngagements();
  }, [sessionEmail]);

  async function loadEngagements() {
    setLoadError(null);
    const { data: sessionData } = await getSupabase().auth.getSession();
    const token = sessionData.session?.access_token;
    if (!token) return;

    try {
      const res = await fetch("/api/engagements", {
        headers: { Authorization: `Bearer ${token}` },
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error ?? "Could not load engagements.");
      setEngagements(body.engagements);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "Could not load engagements.");
    }
  }

  async function handleLogin(e: FormEvent) {
    e.preventDefault();
    if (!configured) {
      setLoginError(NOT_CONFIGURED_MESSAGE);
      return;
    }
    setLoginError(null);
    setLoggingIn(true);
    const { error } = await getSupabase().auth.signInWithPassword({ email, password });
    if (error) setLoginError(error.message);
    setLoggingIn(false);
  }

  async function handleLogout() {
    if (configured) await getSupabase().auth.signOut();
    setSessionEmail(null);
    setEngagements([]);
  }

  if (sessionEmail === undefined) {
    return (
      <main className="flex min-h-screen items-center justify-center">
        <p className="text-neutral">Loading…</p>
      </main>
    );
  }

  if (!sessionEmail) {
    return (
      <main className="flex min-h-screen items-center justify-center px-4">
        <form
          onSubmit={handleLogin}
          className="w-full max-w-sm space-y-4 rounded-xl bg-card p-8 shadow-sm"
        >
          <h1 className="text-xl font-bold text-primary">Facilitator Login</h1>
          {!configured && (
            <p className="rounded-lg bg-yellow-50 p-3 text-sm text-yellow-800">
              {NOT_CONFIGURED_MESSAGE}
            </p>
          )}
          <input
            type="email"
            required
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-lg border border-gray-300 p-3 focus:border-accent focus:outline-none"
          />
          <input
            type="password"
            required
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-lg border border-gray-300 p-3 focus:border-accent focus:outline-none"
          />
          {loginError && <p className="text-sm text-negative">{loginError}</p>}
          <button
            type="submit"
            disabled={loggingIn}
            className="w-full rounded-lg bg-accent py-3 font-semibold text-white transition hover:bg-primary disabled:opacity-50"
          >
            {loggingIn ? "Signing in…" : "Sign In"}
          </button>
        </form>
      </main>
    );
  }

  return (
    <main className="mx-auto min-h-screen max-w-4xl px-4 py-8">
      <header className="mb-8 flex items-center justify-between">
        <h1 className="text-xl font-bold text-primary">Collective Voice | Dashboard</h1>
        <button onClick={handleLogout} className="text-sm font-semibold text-neutral hover:text-primary">
          Logout
        </button>
      </header>

      <div className="mb-6 flex justify-end">
        <Link
          href="/dashboard/create"
          className="rounded-lg bg-accent px-5 py-2 font-semibold text-white transition hover:bg-primary"
        >
          + Create Engagement
        </Link>
      </div>

      {loadError && <p className="mb-4 text-sm text-negative">{loadError}</p>}

      <div className="space-y-4">
        {engagements.map((e) => (
          <div key={e.id} className="rounded-xl bg-card p-5 shadow-sm">
            <p className="font-semibold text-primary">{e.question}</p>
            <p className="mt-1 text-sm uppercase tracking-wide text-accent">{e.phase}</p>
            <p className="mt-2 text-sm text-neutral">
              {e.response_count} responses · avg {e.avg_rating?.toFixed(1) ?? "—"} ⭐
            </p>
            <div className="mt-4 flex gap-3">
              <Link
                href={`/dashboard/${e.id}/analytics`}
                className="rounded-lg border border-accent px-4 py-2 text-sm font-semibold text-accent transition hover:bg-accent hover:text-white"
              >
                View Analytics
              </Link>
              <button className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-semibold text-neutral transition hover:border-primary hover:text-primary">
                Generate Report
              </button>
            </div>
          </div>
        ))}

        {engagements.length === 0 && !loadError && (
          <p className="text-center text-neutral">No engagements yet. Create your first one above.</p>
        )}
      </div>
    </main>
  );
}
