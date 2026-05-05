-- =============================================
-- PADEL CLUB TRACKER - Supabase Schema
-- Run this in: Supabase Dashboard → SQL Editor
-- =============================================

-- Groups
create table if not exists groups (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_at timestamptz default now()
);

-- Players (belong to a group)
create table if not exists players (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  group_id uuid references groups(id) on delete cascade,
  created_at timestamptz default now()
);

-- Sessions (a single court booking)
create table if not exists sessions (
  id uuid primary key default gen_random_uuid(),
  group_id uuid references groups(id) on delete cascade,
  label text not null,
  date date not null,
  court_start time not null,
  court_end time not null,
  created_at timestamptz default now()
);

-- Games (individual matches within a session)
create table if not exists games (
  id uuid primary key default gen_random_uuid(),
  session_id uuid references sessions(id) on delete cascade,
  game_number int not null,
  time_slot text,
  team_a_names text[] default '{}',
  team_b_names text[] default '{}',
  team_a_ids uuid[] default '{}',
  team_b_ids uuid[] default '{}',
  score_a int,
  score_b int,
  created_at timestamptz default now()
);

-- Enable Row Level Security (public read/write for now)
alter table groups enable row level security;
alter table players enable row level security;
alter table sessions enable row level security;
alter table games enable row level security;

-- Public access policies
create policy "Public read groups" on groups for select using (true);
create policy "Public insert groups" on groups for insert with check (true);
create policy "Public update groups" on groups for update using (true);
create policy "Public delete groups" on groups for delete using (true);

create policy "Public read players" on players for select using (true);
create policy "Public insert players" on players for insert with check (true);
create policy "Public update players" on players for update using (true);
create policy "Public delete players" on players for delete using (true);

create policy "Public read sessions" on sessions for select using (true);
create policy "Public insert sessions" on sessions for insert with check (true);
create policy "Public update sessions" on sessions for update using (true);
create policy "Public delete sessions" on sessions for delete using (true);

create policy "Public read games" on games for select using (true);
create policy "Public insert games" on games for insert with check (true);
create policy "Public update games" on games for update using (true);
create policy "Public delete games" on games for delete using (true);
