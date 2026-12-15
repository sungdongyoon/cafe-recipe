-- Privileges are provisioned by UUID only, outside this migration.
create table public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('super_admin','admin','finance')),
  created_at timestamptz not null default now()
);
alter table public.admin_users enable row level security;
revoke all on public.admin_users from public,anon,authenticated;
grant select(user_id,role) on public.admin_users to authenticated;
create policy own_admin_role on public.admin_users for select to authenticated
  using (user_id=(select auth.uid()));

create table private.admin_activity (
  id bigint generated always as identity primary key,
  actor uuid not null, action text not null, target text not null,
  created_at timestamptz not null default now()
);
alter table private.admin_activity enable row level security;
revoke all on private.admin_activity from public,anon,authenticated;

-- Only verified password + TOTP sessions may cross member boundaries.
create function private.admin_console(op text, args jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
  actor_id uuid := auth.uid();
  target_id text := args->>'id';
  skip_rows integer := greatest(0,coalesce((args->>'page')::int,1)-1)*20;
  result jsonb;
begin
  if actor_id is null or (auth.jwt()->>'aal') is distinct from 'aal2'
    or not exists (
      select 1 from public.admin_users a join auth.sessions s on s.user_id=a.user_id
      join auth.users u on u.id=s.user_id
      where a.user_id=actor_id and a.role='super_admin'
        and s.id=(auth.jwt()->>'session_id')::uuid and s.aal='aal2'
        and (s.not_after is null or s.not_after>now())
        and u.deleted_at is null and (u.banned_until is null or u.banned_until<=now())
        and exists(select 1 from auth.mfa_amr_claims m where m.session_id=s.id and m.authentication_method='password')
        and exists(select 1 from auth.mfa_factors f where f.id=s.factor_id and f.user_id=actor_id and f.status='verified' and f.factor_type='totp')
    ) then raise insufficient_privilege; end if;
  case op
    when 'overview' then
      return jsonb_build_object(
        'members',(select count(*) from auth.users where deleted_at is null and email_confirmed_at is not null),
        'pending',(select count(*) from public.seller_applications where status='pending'),
        'withdrawals',(select count(*) from public.member_withdrawal_requests),
        'products',(select count(*) from public.seller_products where deleted_at is null and category in ('drink','dessert')),
        'orders',(select count(*) from public.recipe_orders where paid_at is not null),
        'sales',(select coalesce(sum(amount),0) from public.recipe_orders where paid_at is not null));
    when 'members' then
      select jsonb_agg(r) into result from (select u.id,u.email,m.nickname,u.created_at as date,
        case when a.user_id is not null then a.role when u.email_confirmed_at is null then 'unconfirmed' else 'verified' end as status
        from auth.users u left join public.member_settings m on m.user_id=u.id left join public.admin_users a on a.user_id=u.id
        where u.deleted_at is null order by u.created_at desc,u.id limit 21 offset skip_rows) r;
    when 'withdrawals' then
      select jsonb_agg(r) into result from (select w.user_id as id,u.email,w.reason,w.created_at as date,a.role
        from public.member_withdrawal_requests w join auth.users u on u.id=w.user_id
        left join public.admin_users a on a.user_id=w.user_id order by w.created_at,w.user_id limit 21 offset skip_rows) r;
    when 'sellers','pending' then
      select jsonb_agg(r) into result from (select s.user_id as id,u.email,m.nickname,s.status,s.seller_type,s.company_name,s.representative,s.business_number,s.submitted_at as date
        from public.seller_applications s join auth.users u on u.id=s.user_id left join public.member_settings m on m.user_id=s.user_id
        where op='sellers' or s.status='pending'
        order by (s.status='pending') desc,s.submitted_at desc,s.user_id limit 21 offset skip_rows) r;
    when 'products' then
      select jsonb_agg(r) into result from (select p.id,p.title,p.price amount,m.nickname,p.category,p.created_at as date,p.deleted_at
        from public.seller_products p left join public.member_settings m on m.user_id=p.seller_id
        where p.category in ('drink','dessert') order by p.created_at desc,p.id limit 21 offset skip_rows) r;
    when 'orders' then
      select jsonb_agg(r) into result from (select o.id,p.title,o.amount,o.paid_at as date,u.email
        from public.recipe_orders o join public.seller_products p on p.id=o.product_id left join auth.users u on u.id=o.buyer_id
        where o.paid_at is not null order by o.paid_at desc,o.id limit 21 offset skip_rows) r;
    when 'payouts' then
      select jsonb_agg(r) into result from (select to_char(o.paid_at at time zone 'Asia/Seoul','YYYY-MM') as month,
        p.seller_id as id,m.nickname,u.email,sum(o.amount) as amount,count(*) as sales
        from public.recipe_orders o join public.seller_products p on p.id=o.product_id
        left join public.member_settings m on m.user_id=p.seller_id left join auth.users u on u.id=p.seller_id
        where o.paid_at is not null group by 1,2,3,4 order by 1 desc,2 limit 21 offset skip_rows) r;
    when 'notices' then
      select jsonb_agg(r) into result from (select id::text,title_ko,body_ko,title_en,body_en,pinned,published_at as date
        from public.notices order by pinned desc,published_at desc,id desc limit 21 offset skip_rows) r;
    when 'activity' then
      select jsonb_agg(r) into result from (select h.id,h.action,h.target,h.created_at as date,u.email
        from private.admin_activity h left join auth.users u on u.id=h.actor order by h.id desc limit 21 offset skip_rows) r;
    when 'approve','reject' then
      update public.seller_applications set status=case when op='approve' then 'approved' else 'rejected' end
        where user_id=target_id::uuid and status='pending' and user_id<>actor_id;
      if not found then raise exception 'Application unavailable'; end if;
    when 'withdraw' then
      if not exists(select 1 from public.member_withdrawal_requests w where w.user_id=target_id::uuid
        and w.user_id<>actor_id and not exists(select 1 from public.admin_users a where a.user_id=w.user_id))
        then raise exception 'Request unavailable'; end if;
    when 'publish','edit' then
      if coalesce(length(trim(args->>'title_ko')),0) not between 1 and 150
        or coalesce(length(trim(args->>'body_ko')),0) not between 1 and 10000
        or length(args->>'title_en')>150 or length(args->>'body_en')>10000 then raise exception 'Invalid notice'; end if;
      if op='publish' then
        insert into public.notices(title_ko,body_ko,title_en,body_en,pinned)
        values(trim(args->>'title_ko'),trim(args->>'body_ko'),nullif(trim(args->>'title_en'),''),nullif(trim(args->>'body_en'),''),coalesce((args->>'pinned')::boolean,false))
        returning id::text into target_id;
      else
        update public.notices set title_ko=trim(args->>'title_ko'),body_ko=trim(args->>'body_ko'),
          title_en=nullif(trim(args->>'title_en'),''),body_en=nullif(trim(args->>'body_en'),''),pinned=coalesce((args->>'pinned')::boolean,false)
          where id=target_id::bigint;
        if not found then raise exception 'Notice unavailable'; end if;
      end if;
    when 'remove' then
      delete from public.notices where id=target_id::bigint;
      if not found then raise exception 'Notice unavailable'; end if;
    else raise exception 'Unknown action';
  end case;
  if op in ('approve','reject','withdraw','publish','edit','remove') then
    insert into private.admin_activity(actor,action,target) values(actor_id,op,target_id);
    return 'true'::jsonb;
  end if;
  return coalesce(result,'[]'::jsonb);
end $$;
revoke all on function private.admin_console(text,jsonb) from public,anon,authenticated;
grant execute on function private.admin_console(text,jsonb) to authenticated;

create function public.admin_console(op text,args jsonb default '{}')
returns jsonb language sql security invoker set search_path='' as $$
  select private.admin_console(op,args)
$$;
revoke all on function public.admin_console(text,jsonb) from public,anon,authenticated;
grant execute on function public.admin_console(text,jsonb) to authenticated;
