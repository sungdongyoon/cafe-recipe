alter table public.seller_products
  add column deleted_at timestamptz,
  add column revision integer not null default 0;

grant update(title,category,price,description,hashtags,cover_path,gallery_paths,recipe_path,deleted_at)
  on public.seller_products to authenticated;

create policy "Approved owners edit active listings" on public.seller_products
for update to authenticated
using (seller_id=(select auth.uid()) and deleted_at is null
  and exists(select 1 from public.seller_applications where user_id=(select auth.uid()) and status='approved'))
with check (seller_id=(select auth.uid())
  and exists(select 1 from public.seller_applications where user_id=(select auth.uid()) and status='approved')
  and cover_path ~ '\.(jpg|png|webp)$'
  and not exists (
    select 1 from unnest(array_prepend(cover_path,gallery_paths)) as media(path)
    where not exists (select 1 from storage.objects o where o.bucket_id='product-media'
      and o.owner_id=(select auth.uid())::text and o.name=media.path))
  and exists (select 1 from storage.objects o where o.bucket_id='recipe-pdfs'
    and o.owner_id=(select auth.uid())::text and o.name=recipe_path and (o.metadata->>'size')::bigint>0));

create function public.bump_listing_revision() returns trigger language plpgsql
set search_path='' as $$
begin
  new.revision := old.revision + 1;
  return new;
end $$;
revoke all on function public.bump_listing_revision() from public,anon,authenticated;
create trigger bump_listing_revision before update on public.seller_products
for each row execute function public.bump_listing_revision();

create or replace view public.product_catalog with (security_barrier=true) as
select p.id,p.title,p.category,p.price,p.description,p.created_at,
       coalesce(nullif(trim(m.nickname),''),'판매자') as seller_name,
       p.cover_path,p.hashtags,p.gallery_paths,
       case when m.avatar like 'data:image/jpeg;base64,%' then m.avatar end as seller_avatar
from public.seller_products p join public.seller_applications s on s.user_id=p.seller_id
left join public.member_settings m on m.user_id=p.seller_id
where s.status='approved' and p.deleted_at is null;

-- Only the buyer may see the summary of a delisted purchase. Never return storage paths for PDFs.
create view public.purchased_products with (security_barrier=true) as
select p.id,p.title,p.category,p.cover_path,o.paid_at,
       (p.deleted_at is not null or s.status is distinct from 'approved') as delisted
from public.recipe_orders o join public.seller_products p on p.id=o.product_id
join public.seller_applications s on s.user_id=p.seller_id
where o.buyer_id=(select auth.uid()) and o.paid_at is not null;
revoke all on public.purchased_products from public,anon,authenticated;
grant select on public.purchased_products to authenticated;
