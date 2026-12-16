-- Run after setup.sql in the Supabase SQL Editor.
begin;

create or replace function public.fundora_is_admin()
returns boolean
language sql stable security invoker set search_path = ''
as $$
  select fundora_private.is_admin();
$$;

revoke execute on function public.fundora_is_admin() from public, anon, authenticated, service_role;
grant execute on function public.fundora_is_admin() to authenticated;

insert into fundora_private.administrators (user_id)
values ('212a7c41-85f3-4874-9073-ee7a94cffdea')
on conflict do nothing;

commit;
