create table public.seller_applications (
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  display_name text not null check (length(trim(display_name)) between 1 and 80),
  seller_type text not null check (seller_type in ('individual','sole_proprietor','company')),
  bank_name text not null check (length(trim(bank_name)) between 1 and 80),
  account_number text not null check (account_number ~ '^[0-9]{1,34}$'),
  account_holder text not null check (length(trim(account_holder)) between 1 and 100),
  company_name text,
  representative text,
  business_number text,
  terms_version text not null check (terms_version = 'application-v1'),
  submitted_at timestamptz not null default now(),
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  check (
    (seller_type = 'individual' and company_name is null and representative is null and business_number is null)
    or (seller_type <> 'individual' and coalesce(length(trim(company_name)),0) between 1 and 100
        and coalesce(length(trim(representative)),0) between 1 and 100
        and business_number is not null and business_number ~ '^[0-9]{10}$')
  )
);
alter table public.seller_applications enable row level security;
revoke all on public.seller_applications from public, anon, authenticated;
grant select (user_id, status, display_name) on public.seller_applications to authenticated;
grant insert (display_name, seller_type, bank_name, account_number, account_holder, company_name, representative, business_number, terms_version)
  on public.seller_applications to authenticated;
create policy "Read own application status" on public.seller_applications for select to authenticated
  using (user_id = (select auth.uid()) and (select auth.jwt())->'amr' @> '[{"method":"password"}]'::jsonb);
create policy "Submit own application" on public.seller_applications for insert to authenticated
  with check (user_id = (select auth.uid()) and (select auth.jwt())->'amr' @> '[{"method":"password"}]'::jsonb);
