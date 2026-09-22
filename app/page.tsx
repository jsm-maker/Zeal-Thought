import Link from "next/link";

export default function HomePage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 px-6 text-center">
      <h1 className="text-3xl font-bold text-primary">Collective Voice</h1>
      <p className="max-w-md text-neutral">
        A Zeal Education Group tool for gathering anonymous stakeholder input,
        surfacing shared priorities through peer rating, and giving
        facilitators clear, actionable insight.
      </p>
      <Link
        href="/dashboard"
        className="rounded-lg bg-accent px-6 py-3 font-semibold text-white transition hover:bg-primary"
      >
        Facilitator Login
      </Link>
    </main>
  );
}
