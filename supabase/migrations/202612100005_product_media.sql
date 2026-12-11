insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('product-media','product-media',true,52428800,array['image/jpeg','image/png','image/webp','video/mp4','video/webm']);

alter table public.seller_products
  add column cover_path text,
  add column hashtags text[] not null default '{}',
  add column gallery_paths text[] not null default '{}';
grant insert(cover_path,hashtags,gallery_paths) on public.seller_products to authenticated;

create policy "Approved sellers upload product media" on storage.objects for insert to authenticated
with check (bucket_id='product-media' and owner_id=(select auth.uid())::text
  and name ~ '^[0-9a-f-]{36}\.(jpg|png|webp|mp4|webm)$'
  and exists (select 1 from public.seller_applications where user_id=(select auth.uid()) and status='approved'));
create policy "Read own uploaded files" on storage.objects for select to authenticated
using (bucket_id='product-media' and owner_id=(select auth.uid())::text);
create policy "Remove unused own uploads" on storage.objects for delete to authenticated
using (bucket_id='product-media' and owner_id=(select auth.uid())::text and not exists (
  select 1 from public.seller_products p where p.cover_path=objects.name or objects.name=any(p.gallery_paths)));

create policy "Require uploaded product files" on public.seller_products as restrictive for insert to authenticated
with check (cover_path is not null and cover_path ~ '\.(jpg|png|webp)$'
  and not exists (
    select 1 from unnest(array_prepend(cover_path,gallery_paths)) as media(path)
    where not exists (select 1 from storage.objects o where o.bucket_id='product-media'
      and o.owner_id=(select auth.uid())::text and o.name=media.path)
  ));

create or replace view public.product_catalog with (security_barrier=true) as
select p.id,p.title,p.category,p.price,p.description,p.created_at,s.display_name as seller_name,
       p.cover_path,p.hashtags,p.gallery_paths
from public.seller_products p join public.seller_applications s on s.user_id=p.seller_id
where s.status='approved';
