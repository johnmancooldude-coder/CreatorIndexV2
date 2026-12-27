-- CreatorIndex profile history upgrade
-- Run this once in Supabase SQL Editor after deploying the profile pages.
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

insert into public.creator_history (creator_id, recorded_on, subscribers, views, videos)
select id, current_date, subscribers, views, videos from public.creators
on conflict (creator_id, recorded_on)
do update set subscribers = excluded.subscribers, views = excluded.views, videos = excluded.videos;
