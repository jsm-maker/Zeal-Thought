import type { AnalyticsPayload, EngagementSummary } from "@/types";

// Sample content shown when Supabase isn't connected yet, so the app can be
// clicked through end-to-end (dashboard → create → invite → rate →
// analytics) without a live backend. None of this is persisted anywhere;
// it exists only to demonstrate the UI.

export const DEMO_ENGAGEMENT_ID = "demo-engagement";
export const DEMO_TOKEN = "demo";

const now = new Date().toISOString();

export const DEMO_ENGAGEMENT_PREVIEW = {
  question: "What are our greatest challenges in improving student outcomes?",
  description: "Share your honest perspective — every response is anonymous.",
  phase: "rate",
};

export const DEMO_RATED_RESPONSES = [
  { id: "demo-r1", text: "Need better teacher training in cultural competency", avg_rating: 3.2, rating_count: 42 },
  { id: "demo-r2", text: "Students need more mental health resources", avg_rating: 4.1, rating_count: 88 },
  { id: "demo-r3", text: "Class sizes are too large for teachers to give individual attention", avg_rating: 3.8, rating_count: 51 },
];

export const DEMO_ENGAGEMENTS: EngagementSummary[] = [
  {
    id: DEMO_ENGAGEMENT_ID,
    facilitator_id: "demo-facilitator",
    question: DEMO_ENGAGEMENT_PREVIEW.question,
    description: DEMO_ENGAGEMENT_PREVIEW.description,
    invite_token: DEMO_TOKEN,
    start_date: null,
    end_date: null,
    max_participants: 150,
    phase: "results",
    created_at: now,
    updated_at: now,
    response_count: 127,
    avg_rating: 3.8,
  },
  {
    id: "demo-engagement-2",
    facilitator_id: "demo-facilitator",
    question: "What would make our district a better place to teach?",
    description: null,
    invite_token: "demo-2",
    start_date: null,
    end_date: null,
    max_participants: null,
    phase: "share",
    created_at: now,
    updated_at: now,
    response_count: 14,
    avg_rating: null,
  },
];

const DEMO_ANALYTICS_FULL: AnalyticsPayload = {
  engagement: DEMO_ENGAGEMENTS[0],
  stats: { total_responses: 127, avg_rating: 3.8, completion_rate: 84.7 },
  themes: [
    {
      id: "demo-t1",
      engagement_id: DEMO_ENGAGEMENT_ID,
      label: "Teacher Professional Development",
      description: "Teachers need better training and support",
      response_count: 34,
      avg_rating: 4.5,
      created_at: now,
    },
    {
      id: "demo-t2",
      engagement_id: DEMO_ENGAGEMENT_ID,
      label: "Mental Health Resources",
      description: "Students need more counseling services",
      response_count: 28,
      avg_rating: 4.1,
      created_at: now,
    },
    {
      id: "demo-t3",
      engagement_id: DEMO_ENGAGEMENT_ID,
      label: "Equity & Inclusion",
      description: null,
      response_count: 22,
      avg_rating: 3.9,
      created_at: now,
    },
  ],
  rating_distribution: { 1: 3, 2: 10, 3: 20, 4: 41, 5: 53 },
  sentiment_breakdown: { positive: 62, neutral: 22, negative: 16 },
  word_cloud: [
    { word: "training", count: 34 },
    { word: "students", count: 30 },
    { word: "mental", count: 26 },
    { word: "health", count: 24 },
    { word: "teachers", count: 22 },
    { word: "support", count: 20 },
    { word: "resources", count: 17 },
    { word: "equity", count: 14 },
    { word: "communication", count: 11 },
    { word: "funding", count: 9 },
  ],
};

const DEMO_ANALYTICS_EARLY: AnalyticsPayload = {
  engagement: DEMO_ENGAGEMENTS[1],
  stats: { total_responses: 14, avg_rating: null, completion_rate: null },
  themes: [],
  rating_distribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
  sentiment_breakdown: { positive: 0, neutral: 0, negative: 0 },
  word_cloud: [],
};

export const DEMO_ANALYTICS_BY_ID: Record<string, AnalyticsPayload> = {
  [DEMO_ENGAGEMENT_ID]: DEMO_ANALYTICS_FULL,
  "demo-engagement-2": DEMO_ANALYTICS_EARLY,
};

export function isDemoToken(token: string): boolean {
  return token === DEMO_TOKEN || token.startsWith("demo-");
}

export function generateDemoInviteToken(): string {
  return `demo-${Math.random().toString(36).slice(2, 8)}`;
}

const STORAGE_PREFIX = "cv_demo_engagement:";

/** Lets the create-engagement demo flow hand its own question/phase to the invite/rate pages. */
export function saveDemoEngagement(
  token: string,
  engagement: { question: string; description: string | null; phase: string }
) {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(STORAGE_PREFIX + token, JSON.stringify(engagement));
  } catch {
    // sessionStorage can throw in private browsing; demo pages fall back to canned content.
  }
}

export function loadDemoEngagement(
  token: string
): { question: string; description: string | null; phase: string } | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(STORAGE_PREFIX + token);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}
