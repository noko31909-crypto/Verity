-- Копия прогресса ученика: одна строка на аккаунт. Устройство читает и пишет только свою строку.
create table public.noxel_progress (
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  data jsonb not null check (jsonb_typeof(data) = 'object' and length(data::text) < 262144),
  stamp bigint not null check (stamp > 0)
);
alter table public.noxel_progress enable row level security;
revoke all on public.noxel_progress from public, anon, authenticated;
grant select, insert, update on public.noxel_progress to authenticated;
create policy read_own on public.noxel_progress for select to authenticated using (user_id=(select auth.uid()));
create policy insert_own on public.noxel_progress for insert to authenticated with check (user_id=(select auth.uid()));
create policy update_own on public.noxel_progress for update to authenticated using (user_id=(select auth.uid())) with check (user_id=(select auth.uid()));
