create schema if not exists private;
create table private.email_lookup_limits (
  bucket text primary key,
  reset_at timestamptz not null,
  attempts integer not null
);
create index email_lookup_expiry on private.email_lookup_limits(reset_at);
alter table private.email_lookup_limits enable row level security;
revoke all on private.email_lookup_limits from public, anon, authenticated;

-- Only the server may request hints. Neither phone numbers nor IPs are stored here.
create function private.lookup_email_hints(member_name text, mobile text, ip_key text, phone_key text)
returns text[] language plpgsql security definer set search_path = '' as $$
declare
  k text;
  n integer;
  hints text[];
begin
  delete from private.email_lookup_limits where reset_at <= now();
  foreach k in array array['ip:' || ip_key, 'tel:' || phone_key] loop
    insert into private.email_lookup_limits as limits(bucket,reset_at,attempts)
    values (k,now()+interval '15 minutes',1)
    on conflict(bucket) do update set attempts=limits.attempts+1
    returning attempts into n;
    if n > 5 then return null; end if;
  end loop;
  select array(
    select distinct
      left(email,case when length(split_part(email,'@',1))>4 then 2 else 1 end)
      || '***@' || case when split_part(email,'@',2) in
        ('gmail.com','naver.com','daum.net','kakao.com','hanmail.net','icloud.com','outlook.com','hotmail.com')
        then split_part(email,'@',2) else left(split_part(email,'@',2),1)||'***' end
    from auth.users
    where email_confirmed_at is not null and deleted_at is null and email is not null
      and raw_user_meta_data->>'full_name'=member_name
      and raw_user_meta_data->>'contact_phone'=mobile
    limit 5
  ) into hints;
  return hints;
end $$;
revoke all on function private.lookup_email_hints(text,text,text,text) from public,anon,authenticated;
grant usage on schema private to service_role;
grant execute on function private.lookup_email_hints(text,text,text,text) to service_role;

create function public.lookup_email_hints(member_name text,mobile text,ip_key text,phone_key text)
returns text[] language sql security invoker set search_path = ''
as $$ select private.lookup_email_hints(member_name,mobile,ip_key,phone_key) $$;
revoke all on function public.lookup_email_hints(text,text,text,text) from public,anon,authenticated;
grant execute on function public.lookup_email_hints(text,text,text,text) to service_role;
