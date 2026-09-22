# Collective Voice

Anonymous stakeholder input, peer rating, and facilitator insight — built by
Zeal Education Group for K-12 clients running engagements, strategic
planning sessions, and school improvement work.

Built from the "Collective Voice — Minimal Build Guide" spec: Next.js 14
(App Router) + TypeScript + TailwindCSS + Supabase, deployed on Vercel.

## How it works

1. **Share** — a facilitator creates an engagement (a prompt/question) and
   sends participants an invite link. No login required; responses are
   tied only to a client-generated `participant_hash`, never PII.
2. **Rate** — participants rate each other's responses 1–5 stars. Ratings
   update live and are anonymous to both raters and authors.
3. **Results** — only the facilitator can see the analytics dashboard:
   themes, rating distribution, sentiment, and common-words summary.

## Stack

| Tool | Purpose |
|---|---|
| Next.js 14 (App Router) + TypeScript | Frontend + API routes |
| TailwindCSS | Styling (no external UI library) |
| Supabase (Postgres + Auth) | Database, facilitator login, row-level security |
| Recharts | Rating distribution chart |
| Vercel | Deployment |

## Project layout

```
app/
  invite/[token]/page.tsx          Participant landing page (share phase)
  rate/[token]/page.tsx            Peer rating page
  dashboard/page.tsx               Facilitator login + engagement list
  dashboard/create/page.tsx        Create engagement form
  dashboard/[id]/analytics/page.tsx  Analytics dashboard (facilitator only)
  api/invite/[token]/route.ts      GET engagement by invite token
  api/responses/route.ts           POST a response
  api/ratings/route.ts             POST a rating
  api/engagements/route.ts         GET (list) / POST (create) — auth required
  api/engagements/[id]/responses/route.ts   GET randomized responses for rating
  api/engagements/[id]/analytics/route.ts   GET full dashboard payload — auth required
components/
  StarRating.tsx                   Shared 1–5 star input
lib/
  supabase/client.ts                Browser Supabase client (anon key)
  supabase/server.ts                Server clients (service role + user-token)
  api-auth.ts                       Resolves the calling facilitator from a Bearer token
  participant.ts                    Client-side participant hash (localStorage)
types/index.ts                     Shared domain types
supabase/migrations/0001_init.sql  Schema, indexes, RLS policies
```

## Getting started

```bash
npm install
cp .env.example .env.local   # fill in Supabase project values
npm run dev
```

1. Create a Supabase project, then run `supabase/migrations/0001_init.sql`
   against it (SQL editor or `supabase db push`).
2. Create a facilitator: sign up a user in Supabase Auth, then insert a
   matching row into `facilitators` (`id` = the auth user's `id`).
3. Set `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and
   `SUPABASE_SERVICE_ROLE_KEY` in `.env.local`.

## Access model

- **Participation is open**: the invite link bypasses auth entirely.
  Responses and ratings are keyed by a hashed, client-generated
  `participant_hash` — never an email or name.
- **Results are restricted**: only the facilitator who owns an engagement
  (enforced by Postgres RLS, not just the API layer) can read raw
  responses/ratings or the analytics endpoint. A board-member read-only
  share link is a Phase 2 item noted in the original build guide.

## Known gaps / Phase 2

These are called out rather than silently deferred:

- **Sentiment and theme clustering are not yet automated.** The `sentiment`
  and `theme_id` columns and the `themes` table exist and the analytics
  route reads them, but nothing populates them yet — that's the OpenAI
  embeddings step (`OPENAI_API_KEY` in `.env.example`) from the original
  spec's tool list, intentionally left out of this minimal build.
- **Export PDF** on the analytics dashboard currently triggers the browser
  print dialog rather than generating a formatted PDF server-side.
- **Dependency advisories**: `next@14.2.35` is the latest 14.x patch, but
  several Next.js DoS advisories (image optimizer, RSC deserialization,
  rewrites) are only fixed in the 15.5.x+/16.x line. Given the spec's
  explicit "Next.js 14" requirement, we stayed on 14.2.35 for this build;
  plan a Next 15 upgrade before a production/public-facing launch. Run
  `npm audit` to review current status.
- **Board-member results sharing** (`/results/:engagement_id?token=xyz`)
  from the spec's access-control section is not yet implemented.
