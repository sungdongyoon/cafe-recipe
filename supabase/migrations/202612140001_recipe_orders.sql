insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('recipe-pdfs','recipe-pdfs',false,52428800,array['application/pdf']);

alter table public.seller_products add column recipe_path text unique;
grant insert(recipe_path) on public.seller_products to authenticated;

create policy "Upload private recipes" on storage.objects for insert to authenticated
with check (bucket_id='recipe-pdfs' and owner_id=(select auth.uid())::text
  and name ~ '^[a-f0-9-]{36}\.pdf$'
  and exists (select 1 from public.seller_applications where user_id=(select auth.uid()) and status='approved'));
create policy "Read own recipes" on storage.objects for select to authenticated
using (bucket_id='recipe-pdfs' and owner_id=(select auth.uid())::text);
create policy "Require seller PDF" on public.seller_products as restrictive for insert to authenticated
with check (recipe_path is not null and exists (
  select 1 from storage.objects o where o.bucket_id='recipe-pdfs' and o.name=recipe_path
  and o.owner_id=(select auth.uid())::text and (o.metadata->>'size')::bigint > 0));

create table public.recipe_orders (
 id uuid primary key default gen_random_uuid(),
 buyer_id uuid not null references auth.users(id),
 product_id uuid not null references public.seller_products(id),
 amount integer not null check(amount>0),
 payment_key text unique,
 created_at timestamptz not null default now(),
 paid_at timestamptz,
 unique(buyer_id,product_id),
 check(paid_at is null or payment_key is not null)
);
alter table public.recipe_orders enable row level security;
revoke all on public.recipe_orders from public, anon, authenticated;
grant select(product_id,paid_at,buyer_id) on public.recipe_orders to authenticated;
grant select,insert,update on public.recipe_orders to service_role;
grant select on public.seller_products to service_role;
create policy "View completed purchases" on public.recipe_orders for select to authenticated
using (buyer_id=(select auth.uid()) and paid_at is not null);

create policy "Remove unlinked recipe uploads" on storage.objects for delete to authenticated
using (bucket_id='recipe-pdfs' and owner_id=(select auth.uid())::text
 and exists (select 1 from public.seller_applications where user_id=(select auth.uid()) and status='approved')
 and not exists (select 1 from public.seller_products where recipe_path=objects.name));
