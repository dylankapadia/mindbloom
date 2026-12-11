-- Mindbloom community schema. Run once in Supabase: SQL Editor -> New query -> paste -> Run.
-- Also enable: Authentication -> Sign In / Providers -> "Allow anonymous sign-ins".

create table if not exists public.profiles (
  id           uuid primary key references auth.users(id) on delete cascade,
  name         text not null check (char_length(name) between 2 and 20),
  avatar       text not null default '🌱' check (char_length(avatar) <= 8),
  total_points int  not null default 0 check (total_points between 0 and 100000),
  week_points  int  not null default 0 check (week_points between 0 and 5000),
  streak       int  not null default 0 check (streak between 0 and 1000),
  level        int  not null default 1 check (level between 1 and 100),
  created_at   timestamptz not null default now()
);

create table if not exists public.posts (
  id         bigint generated always as identity primary key,
  user_id    uuid not null references public.profiles(id) on delete cascade,
  body       text not null check (char_length(body) between 1 and 280),
  hidden     boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists posts_created_idx on public.posts (created_at desc);

create table if not exists public.hearts (
  post_id bigint not null references public.posts(id) on delete cascade,
  user_id uuid   not null references public.profiles(id) on delete cascade,
  primary key (post_id, user_id)
);

create table if not exists public.reports (
  post_id bigint not null references public.posts(id) on delete cascade,
  user_id uuid   not null references public.profiles(id) on delete cascade,
  primary key (post_id, user_id)
);

-- Row-level security
alter table public.profiles enable row level security;
alter table public.posts    enable row level security;
alter table public.hearts   enable row level security;
alter table public.reports  enable row level security;

drop policy if exists "profiles readable" on public.profiles;
create policy "profiles readable"  on public.profiles for select using (true);
drop policy if exists "profiles insert own" on public.profiles;
create policy "profiles insert own" on public.profiles for insert with check (auth.uid() = id);
drop policy if exists "profiles update own" on public.profiles;
create policy "profiles update own" on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id);

drop policy if exists "posts readable" on public.posts;
create policy "posts readable"   on public.posts for select using (not hidden);
drop policy if exists "posts insert own" on public.posts;
create policy "posts insert own" on public.posts for insert with check (auth.uid() = user_id);
drop policy if exists "posts delete own" on public.posts;
create policy "posts delete own" on public.posts for delete using (auth.uid() = user_id);

drop policy if exists "hearts readable" on public.hearts;
create policy "hearts readable"   on public.hearts for select using (true);
drop policy if exists "hearts insert own" on public.hearts;
create policy "hearts insert own" on public.hearts for insert with check (auth.uid() = user_id);
drop policy if exists "hearts delete own" on public.hearts;
create policy "hearts delete own" on public.hearts for delete using (auth.uid() = user_id);

drop policy if exists "reports insert own" on public.reports;
create policy "reports insert own" on public.reports for insert with check (auth.uid() = user_id);

-- Rate limit: one post per 20 seconds per user
create or replace function public.limit_post_rate() returns trigger language plpgsql as $$
begin
  if exists (select 1 from public.posts where user_id = new.user_id and created_at > now() - interval '20 seconds') then
    raise exception 'Slow down a little, you are posting too fast';
  end if;
  return new;
end $$;
drop trigger if exists posts_rate_limit on public.posts;
create trigger posts_rate_limit before insert on public.posts for each row execute function public.limit_post_rate();

-- Auto-hide a post once 3 different people report it
create or replace function public.hide_reported() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from public.reports where post_id = new.post_id) >= 3 then
    update public.posts set hidden = true where id = new.post_id;
  end if;
  return new;
end $$;
drop trigger if exists reports_autohide on public.reports;
create trigger reports_autohide after insert on public.reports for each row execute function public.hide_reported();

-- ===== Accounts & cloud sync (run after the section above) =====
-- Enable: Authentication -> Providers -> Google, and Authentication -> Sign In -> "Allow manual linking".
create table if not exists public.user_data (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  data       jsonb not null default '{}',
  updated_at timestamptz not null default now(),
  check (pg_column_size(data) < 200000)
);
alter table public.user_data enable row level security;
drop policy if exists "own data select" on public.user_data;
create policy "own data select" on public.user_data for select using (auth.uid() = user_id);
drop policy if exists "own data insert" on public.user_data;
create policy "own data insert" on public.user_data for insert with check (auth.uid() = user_id);
drop policy if exists "own data update" on public.user_data;
create policy "own data update" on public.user_data for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Lets a signed-in user permanently delete their own account (cascades to profile, posts, hearts, user_data)
create or replace function public.delete_my_account() returns void language sql security definer set search_path = public, auth as $$
  delete from auth.users where id = auth.uid();
$$;
revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
