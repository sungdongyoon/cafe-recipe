-- Run with psql -v ON_ERROR_STOP=1 on a local migrated database.
begin;
do $test$
declare
  seller uuid := gen_random_uuid();
  buyer uuid := gen_random_uuid();
  other_member uuid := gen_random_uuid();
  product uuid := gen_random_uuid();
  payment text := gen_random_uuid()::text;
begin
  insert into auth.users(id) values(seller),(buyer),(other_member);
  insert into public.seller_applications(user_id,seller_type,terms_version,status)
    values(seller,'individual','application-v1','approved');
  insert into public.seller_products(id,seller_id,title,category,price,description,recipe_path)
    values(product,seller,'test','drink',5000,'test',product::text||'.pdf');
  insert into public.recipe_orders(buyer_id,product_id,amount,paid_at,payment_key)
    values(buyer,product,5000,now(),payment);
  insert into public.member_settings(user_id,nickname) values(buyer,'test');
  insert into public.bookmarks(user_id,product_id) values(buyer,product);
  delete from auth.users where id=seller;
  perform set_config('request.jwt.claim.sub',buyer::text,true);
  if exists(select from public.product_catalog where id=product)
     or not exists(select from public.purchased_products where id=product and delisted)
     or not exists(select from public.seller_products where id=product and seller_id is null
       and deleted_at is not null and recipe_path=product::text||'.pdf')
  then raise exception 'Seller deletion failed'; end if;
  perform set_config('request.jwt.claim.sub',other_member::text,true);
  if exists(select from public.purchased_products where id=product)
  then raise exception 'Unexpected buyer access'; end if;
  delete from auth.users where id=buyer;
  if exists(select from auth.users where id in (seller,buyer))
    or exists(select from public.bookmarks where user_id=buyer)
    or exists(select from public.member_settings where user_id=buyer)
    or not exists(select from public.recipe_orders where payment_key=payment and buyer_id is null
      and amount=5000 and paid_at is not null and product_id=product)
  then raise exception 'Buyer deletion failed'; end if;
end $test$;
rollback;
