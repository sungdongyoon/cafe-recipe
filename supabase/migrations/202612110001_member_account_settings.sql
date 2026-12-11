create table public.member_settings (
user_id uuid primary key references auth.users on delete cascade,
nickname text check (length(nickname) between 1 and 40),
avatar text check (length(avatar) <= 180000 and avatar like 'data:image/jpeg;base64,%'),
bank text, account_number text check(account_number ~ '^[0-9]{6,24}$'), account_holder text
);
alter table public.member_settings enable row level security;
revoke all on public.member_settings from public,anon,authenticated;
grant select,insert,update on public.member_settings to authenticated;
create policy own_settings on public.member_settings for all to authenticated using(user_id=(select auth.uid())) with check(user_id=(select auth.uid()));
create table public.member_withdrawal_requests (
user_id uuid primary key references auth.users on delete cascade, reason text not null check(length(trim(reason)) between 1 and 500), created_at timestamptz not null default now()
);
alter table public.member_withdrawal_requests enable row level security;
revoke all on public.member_withdrawal_requests from public,anon,authenticated;
grant select,insert(user_id,reason) on public.member_withdrawal_requests to authenticated;
create policy own_request_read on public.member_withdrawal_requests for select to authenticated using(user_id=(select auth.uid()));
create policy own_request_insert on public.member_withdrawal_requests for insert to authenticated with check(user_id=(select auth.uid()));
