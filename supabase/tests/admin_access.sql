-- Run with psql -v ON_ERROR_STOP=1. All fixtures are rolled back.
begin;
insert into auth.users(id,email) values
  ('d18f22cf-04e1-4167-8195-b4611b4f54ed','admin-fixture@example.invalid');
insert into public.admin_users(user_id,role)
  values ('d18f22cf-04e1-4167-8195-b4611b4f54ed','super_admin');
set local role authenticated;
set local request.jwt.claims = '{"sub":"d18f22cf-04e1-4167-8195-b4611b4f54ed","aal":"aal1"}';
do $$
begin
  if (select count(role) from public.admin_users) <> 1
    or has_table_privilege('authenticated','public.admin_users','insert,update,delete')
    or has_function_privilege('anon','public.admin_console(text,jsonb)','execute')
  then raise exception 'Invalid administrator permissions'; end if;
  begin
    perform public.admin_console('members');
    raise exception 'MFA was not required';
  exception when insufficient_privilege then null;
  end;
end $$;
set local request.jwt.claims = '{"sub":"40da5b40-0b95-4655-9f6a-6466be97a3a6","aal":"aal2"}';
do $$
begin
  if exists(select role from public.admin_users) then raise exception 'Role leaked'; end if;
  begin
    perform public.admin_console('overview');
    raise exception 'Non-admin access';
  exception when insufficient_privilege then null;
  end;
end $$;
rollback;
