-- CopiPlanner V0.10.19: tabla separada; no altera planner_state.
-- Ejecutar una vez en SQL Editor del proyecto Supabase existente.
begin;
create table if not exists public.copi_activity_daily (
    user_id uuid not null references auth.users(id) on delete cascade,
    device_id uuid not null,
    day date not null,
    data jsonb not null default '{}'::jsonb,
    updated_at timestamptz not null default now(),
    primary key (user_id,device_id,day),
    constraint copi_activity_object check (jsonb_typeof(data) = 'object'),
    constraint copi_activity_size check (octet_length(data::text) <= 2000000)
);
alter table public.copi_activity_daily enable row level security;
revoke all on table public.copi_activity_daily from anon;
grant select, insert, update, delete on table public.copi_activity_daily to authenticated;
drop policy if exists "copi_activity_read_own" on public.copi_activity_daily;
create policy "copi_activity_read_own" on public.copi_activity_daily for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "copi_activity_insert_own" on public.copi_activity_daily;
create policy "copi_activity_insert_own" on public.copi_activity_daily for insert to authenticated with check ((select auth.uid()) = user_id);
drop policy if exists "copi_activity_update_own" on public.copi_activity_daily;
create policy "copi_activity_update_own" on public.copi_activity_daily for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
drop policy if exists "copi_activity_delete_own" on public.copi_activity_daily;
create policy "copi_activity_delete_own" on public.copi_activity_daily for delete to authenticated using ((select auth.uid()) = user_id);
commit;
