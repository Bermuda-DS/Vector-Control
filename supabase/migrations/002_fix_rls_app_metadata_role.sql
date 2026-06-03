-- Fix: RLS policies were reading `auth.jwt() ->> 'role'`, which is always
-- 'authenticated' for any signed-in user. The app's actual role lives in
-- app_metadata.role. Rewrite policies to read from there.

create or replace function public.current_app_role()
returns text
language sql
stable
as $$
  select coalesce(
    nullif(auth.jwt() -> 'app_metadata' ->> 'role', ''),
    'public'
  );
$$;

grant execute on function public.current_app_role() to anon, authenticated;

-- CASES ----------------------------------------------------------------------

drop policy if exists "inspector_read_cases" on cases;
create policy "inspector_read_cases" on cases
  for select to authenticated
  using (public.current_app_role() in ('inspector','admin'));

drop policy if exists "inspector_update_cases" on cases;
create policy "inspector_update_cases" on cases
  for update to authenticated
  using (public.current_app_role() in ('inspector','admin'));

drop policy if exists "admin_all_cases" on cases;
create policy "admin_all_cases" on cases
  for all to authenticated
  using (public.current_app_role() = 'admin')
  with check (public.current_app_role() = 'admin');

-- INSPECTORS -----------------------------------------------------------------

drop policy if exists "inspector_read_inspectors" on inspectors;
create policy "inspector_read_inspectors" on inspectors
  for select to authenticated
  using (public.current_app_role() in ('inspector','admin'));

drop policy if exists "admin_all_inspectors" on inspectors;
create policy "admin_all_inspectors" on inspectors
  for all to authenticated
  using (public.current_app_role() = 'admin')
  with check (public.current_app_role() = 'admin');

-- CASE UPDATES ---------------------------------------------------------------

drop policy if exists "inspector_read_updates" on case_updates;
create policy "inspector_read_updates" on case_updates
  for select to authenticated
  using (public.current_app_role() in ('inspector','admin'));

drop policy if exists "inspector_insert_updates" on case_updates;
create policy "inspector_insert_updates" on case_updates
  for insert to authenticated
  with check (public.current_app_role() in ('inspector','admin'));

drop policy if exists "admin_all_updates" on case_updates;
create policy "admin_all_updates" on case_updates
  for all to authenticated
  using (public.current_app_role() = 'admin')
  with check (public.current_app_role() = 'admin');

-- INVENTORY ------------------------------------------------------------------

drop policy if exists "inspector_read_inventory" on inventory;
create policy "inspector_read_inventory" on inventory
  for select to authenticated
  using (public.current_app_role() in ('inspector','admin'));

drop policy if exists "admin_all_inventory" on inventory;
create policy "admin_all_inventory" on inventory
  for all to authenticated
  using (public.current_app_role() = 'admin')
  with check (public.current_app_role() = 'admin');

-- OVITRAP READINGS -----------------------------------------------------------

drop policy if exists "inspector_read_ovitraps" on ovitrap_readings;
create policy "inspector_read_ovitraps" on ovitrap_readings
  for select to authenticated
  using (public.current_app_role() in ('inspector','admin'));

drop policy if exists "inspector_insert_ovitraps" on ovitrap_readings;
create policy "inspector_insert_ovitraps" on ovitrap_readings
  for insert to authenticated
  with check (public.current_app_role() in ('inspector','admin'));

drop policy if exists "admin_all_ovitraps" on ovitrap_readings;
create policy "admin_all_ovitraps" on ovitrap_readings
  for all to authenticated
  using (public.current_app_role() = 'admin')
  with check (public.current_app_role() = 'admin');
