-- Only the current member can see which inbox still needs verification.
create schema if not exists private;
grant usage on schema private to authenticated;
create function private.pending_inbox() returns text
language sql stable security definer set search_path = ''
as $$
  select case
    when coalesce(email_change, '') = '' then null
    when email_change_confirm_status = 1 and coalesce(email_change_token_current, '') <> ''
      and coalesce(email_change_token_new, '') = '' then 'current'
    when email_change_confirm_status = 1 and coalesce(email_change_token_new, '') <> ''
      and coalesce(email_change_token_current, '') = '' then 'new'
    else 'both' end
  from auth.users where id = (select auth.uid())
$$;
revoke all on function private.pending_inbox() from public, anon;
grant execute on function private.pending_inbox() to authenticated;
create function public.pending_inbox() returns text
language sql stable security invoker set search_path = ''
as $$ select private.pending_inbox() $$;
revoke all on function public.pending_inbox() from public, anon;
grant execute on function public.pending_inbox() to authenticated;
