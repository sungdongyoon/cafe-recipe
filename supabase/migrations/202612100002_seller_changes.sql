alter table public.seller_applications add column account_last4 text
  generated always as (right(account_number, 4)) stored;
grant select (bank_name, account_last4, account_holder, seller_type, company_name, representative, business_number)
  on public.seller_applications to authenticated;
grant update (display_name) on public.seller_applications to authenticated;
create policy "Approved sellers rename themselves" on public.seller_applications for update to authenticated
  using (user_id = (select auth.uid()) and status = 'approved' and (select auth.jwt())->'amr' @> '[{"method":"password"}]'::jsonb)
  with check (user_id = (select auth.uid()) and status = 'approved');

create table public.seller_change_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.seller_applications(user_id) on delete cascade,
  kind text not null check (kind in ('payout','business')),
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  submitted_at timestamptz not null default now(),
  bank_name text, account_number text, account_holder text,
  seller_type text, company_name text, representative text, business_number text,
  check (case when kind = 'payout' then
    coalesce(length(trim(bank_name)),0) between 1 and 80 and coalesce(account_number,'') ~ '^[0-9]{1,34}$'
    and coalesce(length(trim(account_holder)),0) between 1 and 100
    and num_nonnulls(seller_type,company_name,representative,business_number)=0
  else num_nonnulls(bank_name,account_number,account_holder)=0
    and seller_type is not null and (
      (seller_type='individual' and num_nonnulls(company_name,representative,business_number)=0)
      or (seller_type in ('company','sole_proprietor') and coalesce(length(trim(company_name)),0) between 1 and 100
        and coalesce(length(trim(representative)),0) between 1 and 100 and coalesce(business_number,'') ~ '^[0-9]{10}$'))
  end)
);
create unique index seller_one_pending_change on public.seller_change_requests(user_id,kind) where status='pending';
create index seller_change_history on public.seller_change_requests(user_id,submitted_at desc);
alter table public.seller_change_requests enable row level security;
revoke all on public.seller_change_requests from public,anon,authenticated;
grant select (kind,status,submitted_at,user_id) on public.seller_change_requests to authenticated;
grant insert (kind,bank_name,account_number,account_holder,seller_type,company_name,representative,business_number)
  on public.seller_change_requests to authenticated;
create policy "Approved sellers read own reviews" on public.seller_change_requests for select to authenticated
  using (user_id=(select auth.uid()) and exists(select 1 from public.seller_applications s where s.user_id=(select auth.uid()) and s.status='approved'));
create policy "Approved sellers request changes" on public.seller_change_requests for insert to authenticated
  with check (user_id=(select auth.uid()) and exists(select 1 from public.seller_applications s where s.user_id=(select auth.uid()) and s.status='approved'));

create function public.review_seller_change() returns trigger language plpgsql set search_path='' as $$
begin
  if new.status = old.status then return new; end if;
  if old.status <> 'pending' then raise exception 'Request already reviewed'; end if;
  if new.status='approved' then
    if new.kind='payout' then
      update public.seller_applications set bank_name=new.bank_name,account_number=new.account_number,account_holder=new.account_holder
        where user_id=new.user_id and status='approved';
    else
      update public.seller_applications set seller_type=new.seller_type,company_name=new.company_name,representative=new.representative,business_number=new.business_number
        where user_id=new.user_id and status='approved';
    end if;
    if not found then raise exception 'Approved seller required'; end if;
  end if;
  return new;
end; $$;
revoke all on function public.review_seller_change() from public,anon,authenticated;
create trigger review_seller_change before update of status on public.seller_change_requests
for each row execute function public.review_seller_change();
