-- CreatorIndex automatic growth system
-- Run once in Supabase SQL Editor after deploying the updated site.
create extension if not exists pg_cron;

alter table public.creators
  add column if not exists daily_subscriber_gain bigint not null default 0 check (daily_subscriber_gain >= 0),
  add column if not exists daily_view_gain bigint not null default 0 check (daily_view_gain >= 0),
  add column if not exists subscriber_growth_remainder numeric not null default 0,
  add column if not exists view_growth_remainder numeric not null default 0,
  add column if not exists growth_updated_at timestamptz not null default now();

create or replace function public.run_creator_growth_tick()
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.creators c
  set
    subscribers = c.subscribers + floor(
      c.daily_subscriber_gain * greatest(extract(epoch from (now() - c.growth_updated_at)), 0) / 86400
      + c.subscriber_growth_remainder
    )::bigint,
    subscriber_growth_remainder = (
      c.daily_subscriber_gain * greatest(extract(epoch from (now() - c.growth_updated_at)), 0) / 86400
      + c.subscriber_growth_remainder
    ) - floor(
      c.daily_subscriber_gain * greatest(extract(epoch from (now() - c.growth_updated_at)), 0) / 86400
      + c.subscriber_growth_remainder
    ),
    views = c.views + floor(
      c.daily_view_gain * greatest(extract(epoch from (now() - c.growth_updated_at)), 0) / 86400
      + c.view_growth_remainder
    )::bigint,
    view_growth_remainder = (
      c.daily_view_gain * greatest(extract(epoch from (now() - c.growth_updated_at)), 0) / 86400
      + c.view_growth_remainder
    ) - floor(
      c.daily_view_gain * greatest(extract(epoch from (now() - c.growth_updated_at)), 0) / 86400
      + c.view_growth_remainder
    ),
    growth_updated_at = now()
  where c.daily_subscriber_gain > 0
     or c.daily_view_gain > 0;
end;
$$;

-- Replace an earlier job with the same name, then run growth every minute.
select cron.unschedule(jobid)
from cron.job
where jobname = 'creatorindex-growth-every-minute';

select cron.schedule(
  'creatorindex-growth-every-minute',
  '* * * * *',
  $$select public.run_creator_growth_tick();$$
);

-- Prevent browser users from invoking the growth engine directly; the scheduled database job runs it.
revoke all on function public.run_creator_growth_tick() from public, anon, authenticated;

-- The public site can read growth rates, but only admins can edit them.
