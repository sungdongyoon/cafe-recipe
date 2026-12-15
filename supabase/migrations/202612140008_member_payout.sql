begin;
-- Keep the member's account on conflict. Fill only completely missing accounts.
lock table public.seller_applications, public.member_settings in share row exclusive mode;
insert into public.member_settings(user_id,bank,account_number,account_holder)
select user_id,bank_name,account_number,account_holder from public.seller_applications where account_number is not null
on conflict(user_id) do update set bank=excluded.bank,account_number=excluded.account_number,
  account_holder=excluded.account_holder
where member_settings.bank is null and member_settings.account_number is null and member_settings.account_holder is null;
do $$ begin
 if exists (select 1 from public.seller_applications s left join public.member_settings m using(user_id)
   where nullif(trim(m.bank),'') is null or m.account_number is null or nullif(trim(m.account_holder),'') is null)
 then raise exception 'Incomplete member payout details'; end if;
end $$;

alter table public.seller_applications
  drop column account_last4, drop column account_number,
  drop column account_holder, drop column bank_name;
commit;
