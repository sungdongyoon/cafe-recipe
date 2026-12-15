-- Registration state is independent of the browser's login session.
create schema if not exists private;
create table private.pending_signups (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table private.pending_signups enable row level security;
revoke all on private.pending_signups from public, anon, authenticated;

create function private.signup_stage(address text, reserve boolean)
returns text language plpgsql security definer set search_path = '' as $$
declare
  account auth.users%rowtype;
begin
  select * into account from auth.users where email=lower(trim(address)) and deleted_at is null;
  if not found then return 'new'; end if;
  -- Never treat an existing member or a password login as a new signup.
  if account.raw_user_meta_data ? 'contact_phone'
    or account.raw_user_meta_data ? 'full_name'
    or exists(select 1 from public.member_settings where user_id=account.id)
    or exists(select 1 from public.seller_applications where user_id=account.id)
    or exists(select 1 from auth.sessions s join auth.mfa_amr_claims a on a.session_id=s.id
      where s.user_id=account.id and a.authentication_method='password')
    or (account.last_sign_in_at is not null and not exists(
      select 1 from private.pending_signups where user_id=account.id))
  then return 'registered'; end if;
  if reserve then
    insert into private.pending_signups(user_id) values(account.id) on conflict do nothing;
  end if;
  return case when account.email_confirmed_at is null then 'unconfirmed' else 'pending' end;
end $$;
revoke all on function private.signup_stage(text,boolean) from public,anon,authenticated;
grant execute on function private.signup_stage(text,boolean) to service_role;

create function public.signup_stage(address text, reserve boolean default false)
returns text language sql security invoker set search_path = ''
as $$ select private.signup_stage(address,reserve) $$;
revoke all on function public.signup_stage(text,boolean) from public,anon,authenticated;
grant execute on function public.signup_stage(text,boolean) to service_role;

-- A password change, including recovery, ends any unfinished registration.
create function private.finish_pending_signup() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  delete from private.pending_signups where user_id=new.id;
  return new;
end $$;
revoke all on function private.finish_pending_signup() from public,anon,authenticated;
create trigger finish_pending_signup after update of encrypted_password on auth.users
  for each row when (old.encrypted_password is distinct from new.encrypted_password)
  execute function private.finish_pending_signup();
