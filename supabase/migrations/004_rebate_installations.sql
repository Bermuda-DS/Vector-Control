alter table public.trap_installations
  drop constraint trap_installations_trap_type_check;

alter table public.trap_installations
  add constraint trap_installations_trap_type_check
  check (trap_type in ('bait_box', 'ovitrap', 'rebate_box', 'rebate_ovitrap'));
