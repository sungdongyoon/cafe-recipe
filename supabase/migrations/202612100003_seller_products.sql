create table public.seller_products (
  id uuid primary key default gen_random_uuid(),
  seller_id uuid not null default auth.uid() references public.seller_applications(user_id) on delete cascade,
  title text not null check (length(trim(title)) between 1 and 120),
  category text not null check (category in ('drink','bean','dessert')),
  price integer not null check (price > 0),
  description text not null check (length(trim(description)) between 1 and 10000),
  created_at timestamptz not null default now()
);
create index seller_products_by_owner on public.seller_products(seller_id,created_at desc);
alter table public.seller_products enable row level security;
revoke all on public.seller_products from public,anon,authenticated;
grant select on public.seller_products to authenticated;
grant insert (title,category,price,description) on public.seller_products to authenticated;
create policy "Approved sellers view own products" on public.seller_products for select to authenticated
using (seller_id=(select auth.uid()) and exists(select 1 from public.seller_applications s where s.user_id=(select auth.uid()) and s.status='approved'));
create policy "Approved sellers register own products" on public.seller_products for insert to authenticated
with check (seller_id=(select auth.uid()) and exists(select 1 from public.seller_applications s where s.user_id=(select auth.uid()) and s.status='approved'));
