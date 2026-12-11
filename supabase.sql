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

create policy "profiles readable"  on public.profiles for select using (true);
create policy "profiles insert own" on public.profiles for insert with check (auth.uid() = id);
create policy "profiles update own" on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id);

create policy "posts readable"   on public.posts for select using (not hidden);
create policy "posts insert own" on public.posts for insert with check (auth.uid() = user_id);
create policy "posts delete own" on public.posts for delete using (auth.uid() = user_id);

create policy "hearts readable"   on public.hearts for select using (true);
create policy "hearts insert own" on public.hearts for insert with check (auth.uid() = user_id);
create policy "hearts delete own" on public.hearts for delete using (auth.uid() = user_id);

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
