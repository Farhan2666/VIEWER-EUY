-- Alpha 0.9 account beta; additive, leaves existing viewer_euy_room intact.
begin;
create table if not exists public.viewer_euy_accounts (
 user_id uuid primary key references auth.users(id) on delete cascade,
 username text not null default '' check (username = '' or username ~ '^[a-zA-Z0-9._]{2,24}$'),
 version bigint not null default 0 check (version between 0 and 9007199254740991),
 state jsonb check (state is null or (jsonb_typeof(state)='object' and octet_length(state::text)<=1000000)),
 overlay_state jsonb check (overlay_state is null or (jsonb_typeof(overlay_state)='object' and octet_length(overlay_state::text)<=1000000)),
 overlay_hash text unique check (overlay_hash is null or overlay_hash ~ '^[a-f0-9]{64}$'),
 updated_at timestamptz not null default now()
);
alter table public.viewer_euy_accounts enable row level security;
revoke all on public.viewer_euy_accounts from public,anon,authenticated;
grant select,insert,update on public.viewer_euy_accounts to authenticated;
create policy "account owner reads" on public.viewer_euy_accounts for select to authenticated using ((select auth.uid())=user_id);
create policy "account owner inserts" on public.viewer_euy_accounts for insert to authenticated with check ((select auth.uid())=user_id);
create policy "account owner updates" on public.viewer_euy_accounts for update to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
create schema if not exists viewer_euy_private;
revoke all on schema viewer_euy_private from public,anon,authenticated;
grant usage on schema viewer_euy_private to anon,authenticated;
create table viewer_euy_private.live_lease(user_id uuid primary key references auth.users(id) on delete cascade, requested_at timestamptz not null);
alter table viewer_euy_private.live_lease enable row level security;
revoke all on viewer_euy_private.live_lease from public,anon,authenticated;
create function viewer_euy_private.overlay_read(token text) returns jsonb language sql stable security definer set search_path='' as $$
 select a.overlay_state from public.viewer_euy_accounts a
 where token ~ '^[a-f0-9]{64}$' and a.overlay_hash=encode(sha256(convert_to(token,'UTF8')),'hex')
 limit 1
$$;
revoke all on function viewer_euy_private.overlay_read(text) from public;
grant execute on function viewer_euy_private.overlay_read(text) to anon,authenticated;
create function public.viewer_euy_overlay_read(token text) returns jsonb language sql stable security invoker set search_path='' as $$
 select viewer_euy_private.overlay_read(token)
$$;
revoke all on function public.viewer_euy_overlay_read(text) from public;
grant execute on function public.viewer_euy_overlay_read(text) to anon,authenticated;
create function viewer_euy_private.reserve_live() returns boolean language plpgsql security definer set search_path='' as $$
declare uid uuid := auth.uid(); n integer;
begin
 if uid is null then return false; end if;
 insert into viewer_euy_private.live_lease(user_id,requested_at) values(uid,now())
 on conflict(user_id) do update set requested_at=excluded.requested_at
 where viewer_euy_private.live_lease.requested_at < now()-interval '60 seconds';
 get diagnostics n = row_count;
 return n=1;
end;
$$;
revoke all on function viewer_euy_private.reserve_live() from public,anon;
grant execute on function viewer_euy_private.reserve_live() to authenticated;
create function public.viewer_euy_reserve_live() returns boolean language sql security invoker set search_path='' as $$
 select viewer_euy_private.reserve_live()
$$;
revoke all on function public.viewer_euy_reserve_live() from public,anon;
grant execute on function public.viewer_euy_reserve_live() to authenticated;
commit;
