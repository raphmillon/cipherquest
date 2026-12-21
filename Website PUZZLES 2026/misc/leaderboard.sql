-- =====================================================================
-- Puzzle Hub: scores + leaderboard
-- Run in Supabase: SQL Editor > New query > paste this whole file > Run.
-- Safe to run again (it uses IF NOT EXISTS / OR REPLACE / DROP ... IF EXISTS).
-- Assumes your existing table public.profiles(id uuid, username text, role text).
-- =====================================================================

-- 1) Puzzle catalogue: one row per puzzle, with its maximum points.
--    The id must match the keys used in index.html (PUZZLE_MAX / PUZZLE_META).
--    WHEN YOU ADD A PUZZLE (e.g. a Medium one), add a row here too.
create table if not exists public.puzzles (
  id          text primary key,
  title       text not null,
  tier        text not null default 'easy' check (tier in ('easy', 'medium', 'hard')),
  max_points  integer not null default 40 check (max_points > 0)
);

insert into public.puzzles (id, title, tier, max_points) values
  ('bingo',                      'International Bingo',        'easy', 40),
  ('rats',                       'A Plague of Rats',           'easy', 40),
  ('german_compound',            'German Compound',            'easy', 40),
  ('borrowed',                   'Borrowed',                   'easy', 40),
  ('sorted',                     'Sorted',                     'easy', 40),
  ('classroom_cultures',         'Classroom Cultures',         'easy', 40),
  ('confusing_countries',        'Confusing Countries',        'easy', 40),
  ('cross_through_your_plans',   'Cross Through Your Plans',   'easy', 40),
  ('culture_hopping',            'Culture Hopping',            'easy', 40),
  ('multicultural_melodies',     'Multicultural Melodies',     'easy', 40),
  ('eurecycling',                'Eurecycling',                'easy', 40),
  ('eurosport',                  'Eurosport',                  'easy', 40),
  ('film_fiesta',                'Film Fiesta',                'easy', 40),
  ('a_frantic_phonetic_fanatic', 'A Frantic Phonetic Fanatic', 'easy', 40),
  ('where_in_the_world',         'Where in the World?',        'easy', 40)
on conflict (id) do nothing;

-- 2) One row per player per puzzle: that player's best score.
create table if not exists public.puzzle_scores (
  user_id     uuid        not null references auth.users (id) on delete cascade,
  puzzle_id   text        not null references public.puzzles (id) on delete cascade,
  points      integer     not null default 0 check (points >= 0),
  updated_at  timestamptz not null default now(),
  primary key (user_id, puzzle_id)
);

-- 3) Score guard: whatever the browser sends, points can never exceed the
--    puzzle's maximum, and a saved score can only go up (best score kept).
create or replace function public.puzzle_scores_guard()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  cap integer;
begin
  select max_points into cap from public.puzzles where id = new.puzzle_id;
  new.points := least(new.points, cap);
  if tg_op = 'UPDATE' then
    new.user_id   := old.user_id;
    new.puzzle_id := old.puzzle_id;
    new.points    := greatest(new.points, old.points);
  end if;
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists puzzle_scores_guard on public.puzzle_scores;
create trigger puzzle_scores_guard
  before insert or update on public.puzzle_scores
  for each row execute function public.puzzle_scores_guard();

-- 4) Row-level security.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles where id = auth.uid() and role = 'admin'
  );
$$;

alter table public.puzzles       enable row level security;
alter table public.puzzle_scores enable row level security;

-- Puzzles: any signed-in player can read the catalogue; only admins change it.
drop policy if exists "puzzles: read"        on public.puzzles;
drop policy if exists "puzzles: admin write" on public.puzzles;
create policy "puzzles: read" on public.puzzles
  for select to authenticated using (true);
create policy "puzzles: admin write" on public.puzzles
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Scores: players can read, add and raise only THEIR OWN rows.
-- Admins can read everything and delete rows (that is how an admin resets a player).
drop policy if exists "scores: read own or admin" on public.puzzle_scores;
drop policy if exists "scores: insert own"        on public.puzzle_scores;
drop policy if exists "scores: update own"        on public.puzzle_scores;
drop policy if exists "scores: admin delete"      on public.puzzle_scores;
create policy "scores: read own or admin" on public.puzzle_scores
  for select to authenticated using (user_id = auth.uid() or public.is_admin());
create policy "scores: insert own" on public.puzzle_scores
  for insert to authenticated with check (user_id = auth.uid());
create policy "scores: update own" on public.puzzle_scores
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "scores: admin delete" on public.puzzle_scores
  for delete to authenticated using (public.is_admin());

-- 5) Leaderboard. Players can't read each other's rows, so this function does
--    the sum for them and returns ONLY: place, username, total, puzzles solved,
--    and whether the row is the caller. It returns the top N, plus the caller's
--    own row if they are outside the top N. Players with 0 points are not listed.
--    Call from the page with: supabase.rpc('get_leaderboard', { max_rows: 10 })
create or replace function public.get_leaderboard(max_rows integer default 10)
returns table (
  place           bigint,
  username        text,
  total_points    bigint,
  puzzles_solved  bigint,
  is_me           boolean
)
language sql
stable
security definer
set search_path = public
as $$
  with totals as (
    select s.user_id,
           sum(s.points)                              as total_points,
           count(*) filter (where s.points >= p.max_points) as puzzles_solved,
           max(s.updated_at)                          as last_update
    from public.puzzle_scores s
    join public.puzzles p on p.id = s.puzzle_id
    group by s.user_id
    having sum(s.points) > 0
  ),
  ranked as (
    select rank() over (order by t.total_points desc)  as rnk,
           coalesce(pr.username, 'Player')             as uname,
           t.total_points,
           t.puzzles_solved,
           (t.user_id = auth.uid())                    as me,
           t.last_update
    from totals t
    left join public.profiles pr on pr.id = t.user_id
  )
  select r.rnk, r.uname, r.total_points, r.puzzles_solved, r.me
  from ranked r
  where r.rnk <= greatest(1, least(max_rows, 100)) or r.me
  order by r.rnk, r.last_update, r.uname;
$$;

revoke all on function public.get_leaderboard(integer) from public, anon;
grant execute on function public.get_leaderboard(integer) to authenticated;
