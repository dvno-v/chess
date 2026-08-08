-- Run this once in the Supabase SQL editor (Project -> SQL Editor -> New query).
--
-- IMPORTANT: run this whole script, then separately enable Realtime for the
-- table via the dashboard: Database -> Replication -> supabase_realtime ->
-- toggle "games" on. Don't use `alter publication ... add table` here — if
-- that line errors (e.g. publication name differs on some projects) the SQL
-- editor rolls back the ENTIRE script as one transaction, silently deleting
-- the table you just created along with it.
--
-- Note: the trigger function below uses a plain quoted string ('...') for its
-- body instead of $$ dollar-quoting. Some web SQL editors mangle pasted $$
-- blocks (auto-pairing the $ characters), which throws "unterminated
-- dollar-quoted string" — this form sidesteps that entirely.

create table if not exists public.games (
  id text primary key,
  moves jsonb not null default '[]'::jsonb,
  white_id text,
  black_id text,
  version integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Keep updated_at current on every write.
create or replace function public.touch_games_updated_at()
returns trigger as '
begin
  new.updated_at = now();
  return new;
end;
' language plpgsql;

drop trigger if exists games_touch_updated_at on public.games;
create trigger games_touch_updated_at
  before update on public.games
  for each row
  execute function public.touch_games_updated_at();

-- This app has no login system — anyone holding an invite code can read/write
-- that game. That's an acceptable tradeoff for a casual game between friends,
-- not a substitute for real auth if this ever needs to be adversarial-safe.
alter table public.games enable row level security;

drop policy if exists "games are readable by anyone with the code" on public.games;
create policy "games are readable by anyone with the code"
  on public.games for select
  using (true);

drop policy if exists "anyone can create a game" on public.games;
create policy "anyone can create a game"
  on public.games for insert
  with check (true);

drop policy if exists "anyone can update a game" on public.games;
create policy "anyone can update a game"
  on public.games for update
  using (true)
  with check (true);

-- Optional: periodically clean out old abandoned games.
-- delete from public.games where updated_at < now() - interval '7 days';
