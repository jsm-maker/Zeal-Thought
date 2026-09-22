-- Collective Voice: initial schema
-- Tables: facilitators, engagements, responses, ratings, themes
-- Access model: participation is open (no auth, hashed participant id only);
-- results/dashboard restricted to the owning facilitator.

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- facilitators
-- One row per Supabase Auth user who can create/own engagements.
-- ---------------------------------------------------------------------------
create table if not exists facilitators (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null unique,
  name text,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- engagements
-- ---------------------------------------------------------------------------
create table if not exists engagements (
  id uuid primary key default gen_random_uuid(),
  facilitator_id uuid not null references facilitators (id) on delete cascade,
  question text not null,
  description text,
  invite_token uuid not null default gen_random_uuid(),
  start_date timestamptz,
  end_date timestamptz,
  max_participants integer,
  phase text not null default 'share' check (phase in ('share', 'rate', 'results')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists engagements_invite_token_idx on engagements (invite_token);
create index if not exists engagements_facilitator_id_idx on engagements (facilitator_id);

-- ---------------------------------------------------------------------------
-- themes
-- Declared before responses so responses.theme_id can reference it.
-- ---------------------------------------------------------------------------
create table if not exists themes (
  id uuid primary key default gen_random_uuid(),
  engagement_id uuid not null references engagements (id) on delete cascade,
  label text not null,
  description text,
  response_count integer not null default 0,
  avg_rating numeric(3, 2),
  created_at timestamptz not null default now()
);

create index if not exists themes_engagement_id_idx on themes (engagement_id);

-- ---------------------------------------------------------------------------
-- responses
-- participant_hash is a client-generated UUID v4 — never PII.
-- ---------------------------------------------------------------------------
create table if not exists responses (
  id uuid primary key default gen_random_uuid(),
  engagement_id uuid not null references engagements (id) on delete cascade,
  participant_hash uuid not null,
  text varchar(500) not null check (char_length(text) >= 10),
  sentiment text check (sentiment in ('positive', 'neutral', 'negative')),
  theme_id uuid references themes (id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists responses_engagement_id_idx on responses (engagement_id);
create index if not exists responses_sentiment_idx on responses (sentiment);

-- ---------------------------------------------------------------------------
-- ratings
-- One rating per (response, participant); resubmission updates in place.
-- ---------------------------------------------------------------------------
create table if not exists ratings (
  id uuid primary key default gen_random_uuid(),
  response_id uuid not null references responses (id) on delete cascade,
  participant_hash uuid not null,
  stars smallint not null check (stars between 1 and 5),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (response_id, participant_hash)
);

create index if not exists ratings_response_id_idx on ratings (response_id);

-- ---------------------------------------------------------------------------
-- updated_at triggers
-- ---------------------------------------------------------------------------
create or replace function set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists engagements_set_updated_at on engagements;
create trigger engagements_set_updated_at
  before update on engagements
  for each row execute function set_updated_at();

drop trigger if exists ratings_set_updated_at on ratings;
create trigger ratings_set_updated_at
  before update on ratings
  for each row execute function set_updated_at();

-- ---------------------------------------------------------------------------
-- Row Level Security
-- No row exposes facilitator PII (email) to participants: responses,
-- ratings and themes carry no facilitator reference, and engagements'
-- public read excludes facilitator_id via the API layer's column selection.
-- ---------------------------------------------------------------------------
alter table facilitators enable row level security;
alter table engagements enable row level security;
alter table responses enable row level security;
alter table ratings enable row level security;
alter table themes enable row level security;

-- facilitators: a user may only read/update their own row.
create policy facilitators_select_self on facilitators
  for select using (auth.uid() = id);

create policy facilitators_insert_self on facilitators
  for insert with check (auth.uid() = id);

create policy facilitators_update_self on facilitators
  for update using (auth.uid() = id);

-- engagements: public can read via invite_token (enforced at query level by
-- the API, which always filters on invite_token for anonymous access);
-- only the owning facilitator can read/write by id.
create policy engagements_select_public on engagements
  for select using (true);

create policy engagements_insert_owner on engagements
  for insert with check (auth.uid() = facilitator_id);

create policy engagements_update_owner on engagements
  for update using (auth.uid() = facilitator_id);

create policy engagements_delete_owner on engagements
  for delete using (auth.uid() = facilitator_id);

-- responses: anyone can submit; only the owning facilitator can read.
-- (Participant-facing "rate" screen reads through the service role via the
-- API so individual participants never query this table directly.)
create policy responses_insert_public on responses
  for insert with check (true);

create policy responses_select_facilitator on responses
  for select using (
    exists (
      select 1 from engagements e
      where e.id = responses.engagement_id
      and e.facilitator_id = auth.uid()
    )
  );

-- ratings: anyone can submit; only the owning facilitator can read directly
-- (aggregate counts are served to participants via the API, not raw rows).
create policy ratings_insert_public on ratings
  for insert with check (true);

create policy ratings_update_own on ratings
  for update using (true);

create policy ratings_select_facilitator on ratings
  for select using (
    exists (
      select 1 from responses r
      join engagements e on e.id = r.engagement_id
      where r.id = ratings.response_id
      and e.facilitator_id = auth.uid()
    )
  );

-- themes: readable by anyone (results are shareable read-only), writable
-- only by the owning facilitator.
create policy themes_select_public on themes
  for select using (true);

create policy themes_write_facilitator on themes
  for all using (
    exists (
      select 1 from engagements e
      where e.id = themes.engagement_id
      and e.facilitator_id = auth.uid()
    )
  );
