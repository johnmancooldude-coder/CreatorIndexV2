-- CreatorIndex 3.0 additive migration. Safe for existing creator and history records.
create table if not exists public.creator_videos (
 id uuid primary key default gen_random_uuid(),
 creator_id uuid not null references public.creators(id) on delete cascade,
 title text not null,
 description text,
 thumbnail_url text,
 video_url text,
 published_at timestamptz not null default now(),
 views bigint not null default 0 check (views >= 0),
 likes bigint not null default 0 check (likes >= 0),
 comments bigint not null default 0 check (comments >= 0),
 duration_seconds integer not null default 0 check (duration_seconds >= 0),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create index if not exists creator_videos_views_idx on public.creator_videos(views desc);
create index if not exists creator_videos_published_idx on public.creator_videos(published_at desc);
create index if not exists creator_videos_creator_idx on public.creator_videos(creator_id,published_at desc);

create table if not exists public.creator_collaborations (
 id uuid primary key default gen_random_uuid(),
 creator_one uuid not null references public.creators(id) on delete cascade,
 creator_two uuid not null references public.creators(id) on delete cascade,
 title text,
 happened_at date not null default current_date,
 description text,
 created_at timestamptz not null default now(),
 constraint creator_collab_distinct check (creator_one <> creator_two)
);
create table if not exists public.creator_posts (
 id uuid primary key default gen_random_uuid(),
 creator_id uuid not null references public.creators(id) on delete cascade,
 content text not null,
 posted_at timestamptz not null default now(),
 likes bigint not null default 0 check (likes >= 0),
 comments bigint not null default 0 check (comments >= 0),
 created_at timestamptz not null default now()
);
create table if not exists public.creator_milestones (
 id uuid primary key default gen_random_uuid(),
 creator_id uuid not null references public.creators(id) on delete cascade,
 title text not null,
 description text,
 achieved_at date not null default current_date,
 created_at timestamptz not null default now(),
 unique(creator_id,title,achieved_at)
);
alter table public.creator_videos enable row level security;
alter table public.creator_collaborations enable row level security;
alter table public.creator_posts enable row level security;
alter table public.creator_milestones enable row level security;
drop policy if exists creator_videos_public_read on public.creator_videos;
create policy creator_videos_public_read on public.creator_videos for select using(true);
drop policy if exists creator_videos_admin_write on public.creator_videos;
create policy creator_videos_admin_write on public.creator_videos for all using(public.is_creatorindex_admin()) with check(public.is_creatorindex_admin());
drop policy if exists creator_collabs_public_read on public.creator_collaborations;
create policy creator_collabs_public_read on public.creator_collaborations for select using(true);
drop policy if exists creator_collabs_admin_write on public.creator_collaborations;
create policy creator_collabs_admin_write on public.creator_collaborations for all using(public.is_creatorindex_admin()) with check(public.is_creatorindex_admin());
drop policy if exists creator_posts_public_read on public.creator_posts;
create policy creator_posts_public_read on public.creator_posts for select using(true);
drop policy if exists creator_posts_admin_write on public.creator_posts;
create policy creator_posts_admin_write on public.creator_posts for all using(public.is_creatorindex_admin()) with check(public.is_creatorindex_admin());
drop policy if exists creator_milestones_public_read on public.creator_milestones;
create policy creator_milestones_public_read on public.creator_milestones for select using(true);
drop policy if exists creator_milestones_admin_write on public.creator_milestones;
create policy creator_milestones_admin_write on public.creator_milestones for all using(public.is_creatorindex_admin()) with check(public.is_creatorindex_admin());

-- Automatically maintain each creator's video count and video-view contribution.
create or replace function public.sync_creator_video_totals()
returns trigger language plpgsql security definer set search_path=public as $$
declare old_creator uuid; new_creator uuid;
begin
 if tg_op <> 'INSERT' then old_creator := old.creator_id; end if;
 if tg_op <> 'DELETE' then new_creator := new.creator_id; end if;
 if old_creator is not null then
  update public.creators c set
   videos=(select count(*) from public.creator_videos v where v.creator_id=old_creator),
   views=greatest(0,c.views - case when tg_op='UPDATE' and old_creator=new_creator then old.views else old.views end)
     where c.id=old_creator;
 end if;
 if new_creator is not null then
  update public.creators c set
   videos=(select count(*) from public.creator_videos v where v.creator_id=new_creator),
   views=greatest(0,c.views + new.views)
     where c.id=new_creator;
 end if;
 if tg_op='DELETE' then return old; else return new; end if;
end $$;
drop trigger if exists creator_video_totals_trigger on public.creator_videos;
create trigger creator_video_totals_trigger after insert or update or delete on public.creator_videos
for each row execute function public.sync_creator_video_totals();

-- One-time setup: align video counts with any existing imported video rows.
update public.creators c set videos=(select count(*) from public.creator_videos v where v.creator_id=c.id);

-- Automatically award subscriber milestones as creators cross major thresholds.
create or replace function public.award_creator_subscriber_milestones()
returns trigger language plpgsql security definer set search_path=public as $$
declare threshold bigint; label text;
begin
 if new.subscribers > old.subscribers then
  foreach threshold in array array[1000,10000,100000,1000000,10000000,50000000,100000000]::bigint[] loop
   if old.subscribers < threshold and new.subscribers >= threshold then
    label := case threshold when 1000 then '1,000 subscribers' when 10000 then '10,000 subscribers' when 100000 then '100,000 subscribers' when 1000000 then '1 million subscribers' when 10000000 then '10 million subscribers' when 50000000 then '50 million subscribers' else '100 million subscribers' end;
    insert into public.creator_milestones(creator_id,title,description,achieved_at)
    values(new.id,'Reached '||label,'Automatically recorded when the channel crossed this subscriber milestone.',current_date)
    on conflict(creator_id,title,achieved_at) do nothing;
   end if;
  end loop;
 end if;
 return new;
end $$;
drop trigger if exists creator_subscriber_milestones_trigger on public.creators;
create trigger creator_subscriber_milestones_trigger after update of subscribers on public.creators
for each row execute function public.award_creator_subscriber_milestones();
-- Backfill milestones for creators already above each threshold.
do $$
declare c record; threshold bigint; label text;
begin
 for c in select id,subscribers from public.creators loop
  foreach threshold in array array[1000,10000,100000,1000000,10000000,50000000,100000000]::bigint[] loop
   if c.subscribers >= threshold then
    label := case threshold when 1000 then '1,000 subscribers' when 10000 then '10,000 subscribers' when 100000 then '100,000 subscribers' when 1000000 then '1 million subscribers' when 10000000 then '10 million subscribers' when 50000000 then '50 million subscribers' else '100 million subscribers' end;
    insert into public.creator_milestones(creator_id,title,description,achieved_at)
    values(c.id,'Reached '||label,'Milestone recognized during the CreatorIndex 3.0 upgrade.',current_date)
    on conflict(creator_id,title,achieved_at) do nothing;
   end if;
  end loop;
 end loop;
end $$;
