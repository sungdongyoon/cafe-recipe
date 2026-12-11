-- This read-only projection exposes approved sellers' listings without granting
-- shoppers access to the seller's application, payout details or user ID.
create view public.product_catalog with (security_barrier = true) as
select p.id, p.title, p.category, p.price, p.description, p.created_at,
       s.display_name as seller_name
from public.seller_products p
join public.seller_applications s on s.user_id = p.seller_id
where s.status = 'approved';
revoke all on public.product_catalog from public, anon, authenticated;
grant select on public.product_catalog to anon, authenticated;
