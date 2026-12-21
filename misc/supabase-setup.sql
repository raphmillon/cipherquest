-- Puzzle Hub: run this once in Supabase -> SQL Editor.

-- 1. Profiles table
create table if not exists public.profiles (
  id uuid primary key references auth.users on delete cascade,
  username text not null,
  role text not null default 'user' check (role in ('user', 'admin'))
);

-- Usernames are unique, ignoring upper/lower case
create unique index if not exists profiles_username_key
  on public.profiles (lower(username));

-- 2. Create the profile automatically when an account is created
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, username)
  values (new.id, new.raw_user_meta_data->>'username');
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 3. Row level security
alter table public.profiles enable row level security;

-- Helper so admin checks don't recurse into the profiles policy
create or replace function public.is_admin()
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1 from public.profiles where id = auth.uid() and role = 'admin'
  );
$$;

drop policy if exists "read own profile" on public.profiles;
create policy "read own profile" on public.profiles
  for select using (auth.uid() = id);

drop policy if exists "admins read all profiles" on public.profiles;
create policy "admins read all profiles" on public.profiles
  for select using (public.is_admin());

-- Only admins can change roles (and only the role column)
drop policy if exists "admins update roles" on public.profiles;
create policy "admins update roles" on public.profiles
  for update using (public.is_admin()) with check (public.is_admin());

-- Table permissions (rules above only work if the table is reachable at all)
grant usage on schema public to anon, authenticated;
grant select on public.profiles to authenticated;
grant update (role) on public.profiles to authenticated;

-- Regular users have no insert/delete access: nobody can create or remove profiles from the browser.

-- 4. Make yourself an admin (after creating your account on the site):
-- update public.profiles set role = 'admin' where lower(username) = 'your_username';
