create or replace view public.product_catalog with (security_barrier=true) as
select p.id,p.title,p.category,p.price,p.description,p.created_at,
       coalesce(nullif(trim(m.nickname),''),'판매자') as seller_name,
       p.cover_path,p.hashtags,p.gallery_paths,
       case when m.avatar like 'data:image/jpeg;base64,%' then m.avatar end as seller_avatar
from public.seller_products p join public.seller_applications s on s.user_id=p.seller_id
left join public.member_settings m on m.user_id=p.seller_id
where s.status='approved';
