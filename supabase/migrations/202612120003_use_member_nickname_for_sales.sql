insert into public.member_settings(user_id,nickname)
select s.user_id, left(trim(s.display_name),40) from public.seller_applications s
left join public.member_settings m using(user_id)
where nullif(trim(m.nickname),'') is null
on conflict (user_id) do update set nickname=excluded.nickname
where nullif(trim(member_settings.nickname),'') is null;

create or replace view public.product_catalog with (security_barrier=true) as
select p.id,p.title,p.category,p.price,p.description,p.created_at,
       coalesce(nullif(trim(m.nickname),''),'판매자') as seller_name,
       p.cover_path,p.hashtags,p.gallery_paths
from public.seller_products p join public.seller_applications s on s.user_id=p.seller_id
left join public.member_settings m on m.user_id=p.seller_id
where s.status='approved';

alter table public.seller_applications alter column display_name drop not null;
revoke update(display_name) on public.seller_applications from authenticated;
