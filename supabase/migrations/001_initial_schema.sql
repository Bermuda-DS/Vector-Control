-- ============================================================================
-- Bermuda Vector Control Platform — Initial Schema
-- Environmental Health Unit, Department of Health, Government of Bermuda
-- ============================================================================

-- ---------- TABLES ----------------------------------------------------------

create table if not exists inspectors (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid references auth.users(id),
  full_name       text not null,
  initials        text not null,
  speciality      text check (speciality in ('rodent','mosquito','general')),
  districts       text[],
  is_active       boolean default true,
  created_at      timestamptz default now()
);

create table if not exists cases (
  id                    uuid primary key default gen_random_uuid(),
  case_ref              text unique not null,
  pest_type             text not null check (pest_type in ('rodent','mosquito')),
  severity              text not null check (severity in ('low','medium','high')),
  status                text not null default 'open'
                          check (status in ('open','active','urgent','closed')),
  address               text not null,
  parish                text not null,
  property_type         text,
  first_name            text not null,
  last_name             text not null,
  phone                 text not null,
  email                 text,
  description           text,
  has_pets_children     boolean default false,
  is_rental             boolean default false,
  previous_case         boolean default false,
  inspector_id          uuid references inspectors(id),
  bait_boxes_installed  integer default 0,
  ovitraps_installed    integer default 0,
  latitude              float,
  longitude             float,
  created_at            timestamptz default now(),
  updated_at            timestamptz default now(),
  closed_at             timestamptz
);

create table if not exists case_updates (
  id            uuid primary key default gen_random_uuid(),
  case_id       uuid references cases(id) on delete cascade,
  inspector_id  uuid references inspectors(id),
  update_type   text check (update_type in (
                  'inspection','bait_placed','ovitrap_placed',
                  'status_change','note','closed')),
  notes         text,
  status_to     text,
  created_at    timestamptz default now()
);

create table if not exists inventory (
  id          uuid primary key default gen_random_uuid(),
  item_type   text not null check (item_type in (
                'bait_box','ovitrap','snap_trap_rat','snap_trap_mouse')),
  total_stock integer default 0,
  deployed    integer default 0,
  unit_cost   numeric(6,2),
  updated_at  timestamptz default now()
);

create table if not exists ovitrap_readings (
  id             uuid primary key default gen_random_uuid(),
  case_id        uuid references cases(id),
  trap_location  text,
  egg_count      integer,
  reading_date   date,
  inspector_id   uuid references inspectors(id),
  parish         text,
  notes          text,
  created_at     timestamptz default now()
);

-- ---------- INDEXES ---------------------------------------------------------

create index if not exists idx_cases_status     on cases(status);
create index if not exists idx_cases_parish     on cases(parish);
create index if not exists idx_cases_pest_type  on cases(pest_type);
create index if not exists idx_cases_created_at on cases(created_at desc);

-- ---------- REALTIME --------------------------------------------------------

do $$
begin
  begin
    alter publication supabase_realtime add table cases;
  exception when duplicate_object then null;
  end;
end$$;

-- ---------- GRANTS (Data API hardening) -------------------------------------
-- Required for Supabase projects under the 2026-10-30 Data API rules.
grant usage on schema public to anon, authenticated, service_role;

grant select, insert            on public.cases            to anon;
grant select, insert, update, delete on public.cases       to authenticated;
grant all on public.cases                                  to service_role;

grant select, insert, update, delete on public.inspectors       to authenticated;
grant all on public.inspectors                                  to service_role;

grant select, insert, update, delete on public.case_updates     to authenticated;
grant all on public.case_updates                                to service_role;

grant select, insert, update, delete on public.inventory        to authenticated;
grant all on public.inventory                                   to service_role;

grant select, insert, update, delete on public.ovitrap_readings to authenticated;
grant all on public.ovitrap_readings                            to service_role;

-- ---------- ROW LEVEL SECURITY ---------------------------------------------

alter table cases            enable row level security;
alter table inspectors       enable row level security;
alter table case_updates     enable row level security;
alter table inventory        enable row level security;
alter table ovitrap_readings enable row level security;

-- CASES ----------------------------------------------------------------------

drop policy if exists "public_insert_cases" on cases;
create policy "public_insert_cases" on cases
  for insert to anon with check (true);

drop policy if exists "public_read_own_case" on cases;
create policy "public_read_own_case" on cases
  for select to anon
  using (case_ref = current_setting('app.case_ref', true)
     and phone    = current_setting('app.phone',    true));

drop policy if exists "inspector_read_cases" on cases;
create policy "inspector_read_cases" on cases
  for select to authenticated
  using ((auth.jwt() ->> 'role') in ('inspector','admin'));

drop policy if exists "inspector_update_cases" on cases;
create policy "inspector_update_cases" on cases
  for update to authenticated
  using ((auth.jwt() ->> 'role') in ('inspector','admin'));

drop policy if exists "admin_all_cases" on cases;
create policy "admin_all_cases" on cases
  for all to authenticated
  using ((auth.jwt() ->> 'role') = 'admin')
  with check ((auth.jwt() ->> 'role') = 'admin');

-- INSPECTORS -----------------------------------------------------------------

drop policy if exists "inspector_read_inspectors" on inspectors;
create policy "inspector_read_inspectors" on inspectors
  for select to authenticated
  using ((auth.jwt() ->> 'role') in ('inspector','admin'));

drop policy if exists "admin_all_inspectors" on inspectors;
create policy "admin_all_inspectors" on inspectors
  for all to authenticated
  using ((auth.jwt() ->> 'role') = 'admin')
  with check ((auth.jwt() ->> 'role') = 'admin');

-- CASE UPDATES ---------------------------------------------------------------

drop policy if exists "inspector_read_updates" on case_updates;
create policy "inspector_read_updates" on case_updates
  for select to authenticated
  using ((auth.jwt() ->> 'role') in ('inspector','admin'));

drop policy if exists "inspector_insert_updates" on case_updates;
create policy "inspector_insert_updates" on case_updates
  for insert to authenticated
  with check ((auth.jwt() ->> 'role') in ('inspector','admin'));

drop policy if exists "admin_all_updates" on case_updates;
create policy "admin_all_updates" on case_updates
  for all to authenticated
  using ((auth.jwt() ->> 'role') = 'admin')
  with check ((auth.jwt() ->> 'role') = 'admin');

-- INVENTORY ------------------------------------------------------------------

drop policy if exists "inspector_read_inventory" on inventory;
create policy "inspector_read_inventory" on inventory
  for select to authenticated
  using ((auth.jwt() ->> 'role') in ('inspector','admin'));

drop policy if exists "admin_all_inventory" on inventory;
create policy "admin_all_inventory" on inventory
  for all to authenticated
  using ((auth.jwt() ->> 'role') = 'admin')
  with check ((auth.jwt() ->> 'role') = 'admin');

-- OVITRAP READINGS -----------------------------------------------------------

drop policy if exists "inspector_read_ovitraps" on ovitrap_readings;
create policy "inspector_read_ovitraps" on ovitrap_readings
  for select to authenticated
  using ((auth.jwt() ->> 'role') in ('inspector','admin'));

drop policy if exists "inspector_insert_ovitraps" on ovitrap_readings;
create policy "inspector_insert_ovitraps" on ovitrap_readings
  for insert to authenticated
  with check ((auth.jwt() ->> 'role') in ('inspector','admin'));

drop policy if exists "admin_all_ovitraps" on ovitrap_readings;
create policy "admin_all_ovitraps" on ovitrap_readings
  for all to authenticated
  using ((auth.jwt() ->> 'role') = 'admin')
  with check ((auth.jwt() ->> 'role') = 'admin');
