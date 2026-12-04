create table public.noxel_attempts (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  event_id uuid not null,
  at timestamptz not null,
  domain text not null check (domain in ('math','code','course','codeforces')),
  skill text not null check (length(skill) between 1 and 80),
  item text not null check (length(item) between 1 and 240),
  correct boolean not null,
  guess double precision not null check (guess > 0 and guess < 1),
  cause text not null default '' check (length(cause) <= 200),
  primary key(user_id,event_id)
);
alter table public.noxel_attempts enable row level security;
revoke all on public.noxel_attempts from public, anon, authenticated;
grant select, insert on public.noxel_attempts to authenticated;
create policy read_own on public.noxel_attempts for select to authenticated using (user_id=(select auth.uid()));
create policy insert_own on public.noxel_attempts for insert to authenticated with check (user_id=(select auth.uid()));

-- Both quotas are incremented in the same transaction. No transcript is retained.
create table public.noxel_tutor_usage (
  day date not null, bucket text not null, used integer not null, primary key(day,bucket)
);
alter table public.noxel_tutor_usage enable row level security;
revoke all on public.noxel_tutor_usage from public, anon, authenticated;
create function public.noxel_reserve_tutor() returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  today date := (now() at time zone 'utc')::date;
begin
  if uid is null then return false; end if;
  insert into public.noxel_tutor_usage values(today,'global',0) on conflict do nothing;
  perform 1 from public.noxel_tutor_usage where day=today and bucket='global' for update;
  if (select used from public.noxel_tutor_usage where day=today and bucket='global') >= 400 then return false; end if;
  insert into public.noxel_tutor_usage values(today,uid::text,1)
    on conflict(day,bucket) do update set used=noxel_tutor_usage.used+1 where noxel_tutor_usage.used < 30;
  if not found then return false; end if;
  update public.noxel_tutor_usage set used=used+1 where day=today and bucket='global';
  return true;
end $$;
revoke all on function public.noxel_reserve_tutor() from public, anon;
grant execute on function public.noxel_reserve_tutor() to authenticated;
