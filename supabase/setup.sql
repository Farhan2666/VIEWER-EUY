-- Viewer Euy single-room beta storage. Run in a NEW dedicated project only.
begin;
create table if not exists public.viewer_euy_room (
  id text primary key check (id = 'main'),
  version bigint not null default 0 check (version >= 0 and version <= 9007199254740991),
  state jsonb,
  updated_at timestamptz not null default now(),
  constraint viewer_euy_state_object check (state is null or (jsonb_typeof(state) = 'object' and octet_length(state::text) <= 1000000))
);
alter table public.viewer_euy_room enable row level security;
revoke all on table public.viewer_euy_room from public, anon, authenticated;
grant select, insert, update on table public.viewer_euy_room to service_role;
insert into public.viewer_euy_room (id) values ('main') on conflict (id) do nothing;
commit;

-- Verify without exposing viewer content.
select id, version, updated_at from public.viewer_euy_room where id = 'main';
select relrowsecurity from pg_class where oid = 'public.viewer_euy_room'::regclass;
select has_table_privilege('anon', 'public.viewer_euy_room', 'SELECT') as anon_read,
       has_table_privilege('authenticated', 'public.viewer_euy_room', 'UPDATE') as authenticated_write,
       has_table_privilege('service_role', 'public.viewer_euy_room', 'UPDATE') as server_write;
