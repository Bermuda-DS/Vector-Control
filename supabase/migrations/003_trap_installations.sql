create table public.trap_installations (
  id uuid primary key default gen_random_uuid(),
  case_id uuid not null references public.cases(id) on delete cascade,
  trap_type text not null check (trap_type in ('bait_box', 'ovitrap')),
  installation_date date not null,
  location text not null check (length(trim(location)) > 0),
  quantity integer not null check (quantity > 0),
  created_at timestamptz not null default now()
);

create index idx_trap_installations_case_date
  on public.trap_installations (case_id, installation_date desc, created_at desc);

alter table public.trap_installations enable row level security;

grant select, insert on public.trap_installations to authenticated;
grant all on public.trap_installations to service_role;

create policy "inspector_read_trap_installations" on public.trap_installations
  for select to authenticated
  using (public.current_app_role() in ('inspector', 'admin'));

create policy "inspector_insert_trap_installations" on public.trap_installations
  for insert to authenticated
  with check (public.current_app_role() in ('inspector', 'admin'));

create function public.add_trap_installation_to_case()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  update public.cases
  set bait_boxes_installed = coalesce(bait_boxes_installed, 0)
        + case when new.trap_type = 'bait_box' then new.quantity else 0 end,
      ovitraps_installed = coalesce(ovitraps_installed, 0)
        + case when new.trap_type = 'ovitrap' then new.quantity else 0 end,
      updated_at = now()
  where id = new.case_id;

  if not found then
    raise exception 'Unable to update case totals for trap installation';
  end if;
  return new;
end;
$$;

create trigger trap_installation_update_case
  after insert on public.trap_installations
  for each row execute function public.add_trap_installation_to_case();
