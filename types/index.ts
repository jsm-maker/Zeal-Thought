export type EngagementPhase = "share" | "rate" | "results";
export type Sentiment = "positive" | "neutral" | "negative";

export interface Engagement {
  id: string;
  facilitator_id: string;
  question: string;
  description: string | null;
  invite_token: string;
  start_date: string | null;
  end_date: string | null;
  max_participants: number | null;
  phase: EngagementPhase;
  created_at: string;
  updated_at: string;
}

export interface EngagementSummary extends Engagement {
  response_count: number;
  avg_rating: number | null;
}

export interface Response {
  id: string;
  engagement_id: string;
  participant_hash: string;
  text: string;
  sentiment: Sentiment | null;
  theme_id: string | null;
  created_at: string;
}

export interface ResponseWithRating extends Response {
  avg_rating: number;
  rating_count: number;
}

export interface Rating {
  id: string;
  response_id: string;
  participant_hash: string;
  stars: number;
  created_at: string;
  updated_at: string;
}

export interface Theme {
  id: string;
  engagement_id: string;
  label: string;
  description: string | null;
  response_count: number;
  avg_rating: number | null;
  created_at: string;
}

export interface Facilitator {
  id: string;
  email: string;
  name: string | null;
  created_at: string;
}

export interface AnalyticsPayload {
  engagement: Engagement;
  stats: {
    total_responses: number;
    avg_rating: number | null;
    completion_rate: number | null;
  };
  themes: Theme[];
  rating_distribution: Record<1 | 2 | 3 | 4 | 5, number>;
  sentiment_breakdown: Record<Sentiment, number>;
  word_cloud: { word: string; count: number }[];
}
