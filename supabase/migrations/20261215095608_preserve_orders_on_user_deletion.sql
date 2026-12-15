-- Keep the order, payment key and amount. A new account cannot inherit old purchases.
alter table public.recipe_orders
  alter column buyer_id drop not null,
  drop constraint recipe_orders_buyer_id_fkey,
  add constraint recipe_orders_buyer_id_fkey foreign key (buyer_id)
    references auth.users(id) on delete set null;

-- Deleting a seller application must not cascade through paid products.
alter table public.seller_products
  alter column seller_id drop not null,
  drop constraint seller_products_seller_id_fkey,
  add constraint seller_products_seller_id_fkey foreign key (seller_id)
    references public.seller_applications(user_id) on delete set null;

create function private.delist_orphaned_product() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.deleted_at := coalesce(old.deleted_at, now());
  return new;
end $$;
revoke all on function private.delist_orphaned_product() from public, anon, authenticated;
create trigger delist_orphaned_product before update of seller_id on public.seller_products
  for each row when (old.seller_id is not null and new.seller_id is null)
  execute function private.delist_orphaned_product();

-- Public catalog still requires an approved seller. Retain paid items in the buyer's library.
create or replace view public.purchased_products with (security_barrier=true) as
select p.id,p.title,p.category,p.cover_path,o.paid_at,
       (p.deleted_at is not null or s.status is distinct from 'approved') as delisted
from public.recipe_orders o join public.seller_products p on p.id=o.product_id
left join public.seller_applications s on s.user_id=p.seller_id
where o.buyer_id=(select auth.uid()) and o.paid_at is not null;
