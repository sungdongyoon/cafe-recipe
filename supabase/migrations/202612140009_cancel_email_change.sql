-- Cancel only the signed-in member's matching request. Never update the login address.
create function private.cancel_email_change(expected_email text, expected_sent_at timestamptz)
returns boolean language plpgsql security definer set search_path = '' as $$
declare
  member_id uuid := auth.uid();
begin
  update auth.users
     set email_change = '',
         email_change_sent_at = null,
         email_change_confirm_status = 0,
         email_change_token_current = '',
         email_change_token_new = '',
         updated_at = now()
   where id = member_id and email_change <> ''
     and email_change = expected_email and email_change_sent_at = expected_sent_at;
  if not found then return false; end if;

  delete from auth.one_time_tokens
   where user_id = member_id
     and token_type in ('email_change_token_current', 'email_change_token_new');
  return true;
end $$;
revoke all on function private.cancel_email_change(text,timestamptz) from public,anon;
grant execute on function private.cancel_email_change(text,timestamptz) to authenticated;

create function public.cancel_email_change(expected_email text, expected_sent_at timestamptz)
returns boolean language sql security invoker set search_path = ''
as $$ select private.cancel_email_change(expected_email,expected_sent_at) $$;
revoke all on function public.cancel_email_change(text,timestamptz) from public,anon;
grant execute on function public.cancel_email_change(text,timestamptz) to authenticated;
