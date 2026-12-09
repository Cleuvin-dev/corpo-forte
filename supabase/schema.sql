create table if not exists public.corpo_forte_sync (
  id integer primary key check (id = 1),
  revision integer not null check (revision > 0),
  snapshot jsonb not null
);

alter table public.corpo_forte_sync enable row level security;
revoke all on table public.corpo_forte_sync from anon, authenticated;
grant select, insert, update on table public.corpo_forte_sync to service_role;
