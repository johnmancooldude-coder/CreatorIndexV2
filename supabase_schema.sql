-- CreatorIndex V1 database
-- Run this entire file in Supabase SQL Editor.
create extension if not exists pgcrypto;
create table if not exists public.admin_users(user_id uuid primary key references auth.users(id) on delete cascade,created_at timestamptz not null default now());
create table if not exists public.creators(
 id uuid primary key default gen_random_uuid(),
 name text not null,
 channel_name text,
 handle text,
 country text,
 subscribers bigint not null default 0 check(subscribers>=0),
 views bigint not null default 0 check(views>=0),
 videos integer not null default 0 check(videos>=0),
 avatar_url text,
 channel_url text,
 created_date date,
 description text,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create index if not exists creators_subscribers_idx on public.creators(subscribers desc);
create index if not exists creators_views_idx on public.creators(views desc);
create index if not exists creators_name_idx on public.creators(lower(name));
create table if not exists public.creator_history(
 id uuid primary key default gen_random_uuid(),
 creator_id uuid not null references public.creators(id) on delete cascade,
 recorded_on date not null default current_date,
 subscribers bigint not null default 0,
 views bigint not null default 0,
 videos integer not null default 0,
 note text,
 created_at timestamptz not null default now(),
 unique(creator_id,recorded_on)
);
create index if not exists creator_history_lookup_idx on public.creator_history(creator_id,recorded_on desc);
create or replace function public.is_creatorindex_admin() returns boolean language sql security definer stable set search_path=public as $$
 select exists(select 1 from public.admin_users where user_id=auth.uid());
$$;
create or replace function public.touch_creator_updated_at() returns trigger language plpgsql set search_path=public as $$
begin new.updated_at=now(); return new; end $$;
drop trigger if exists creators_touch_updated_at on public.creators;
create trigger creators_touch_updated_at before update on public.creators for each row execute function public.touch_creator_updated_at();
alter table public.creators enable row level security;
alter table public.creator_history enable row level security;
alter table public.admin_users enable row level security;
drop policy if exists creators_public_read on public.creators;
create policy creators_public_read on public.creators for select using(true);
drop policy if exists creators_admin_write on public.creators;
create policy creators_admin_write on public.creators for all using(public.is_creatorindex_admin()) with check(public.is_creatorindex_admin());
drop policy if exists history_public_read on public.creator_history;
create policy history_public_read on public.creator_history for select using(true);
drop policy if exists history_admin_write on public.creator_history;
create policy history_admin_write on public.creator_history for all using(public.is_creatorindex_admin()) with check(public.is_creatorindex_admin());
drop policy if exists admin_self_read on public.admin_users;
create policy admin_self_read on public.admin_users for select using(user_id=auth.uid());
-- IMPORTANT: after creating your Supabase Auth user, add your own UUID:
-- insert into public.admin_users(user_id) values ('YOUR-AUTH-USER-UUID');
-- Do not expose a service_role key in frontend files.


-- CreatorIndex profile history: record a daily snapshot whenever a creator is added or edited.
create or replace function public.record_creator_history()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.creator_history (creator_id, recorded_on, subscribers, views, videos)
  values (new.id, current_date, new.subscribers, new.views, new.videos)
  on conflict (creator_id, recorded_on)
  do update set subscribers = excluded.subscribers,
                views = excluded.views,
                videos = excluded.videos;
  return new;
end;
$$;
drop trigger if exists creators_record_history on public.creators;
create trigger creators_record_history
after insert or update of subscribers, views, videos on public.creators
for each row execute function public.record_creator_history();

-- Seed a starting snapshot for creators already in the database.
insert into public.creator_history (creator_id, recorded_on, subscribers, views, videos)
select id, current_date, subscribers, views, videos from public.creators
on conflict (creator_id, recorded_on)
do update set subscribers = excluded.subscribers, views = excluded.views, videos = excluded.videos;
