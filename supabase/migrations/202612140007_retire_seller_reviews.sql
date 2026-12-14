-- Archive the retired workflow without deleting historical records.
alter table public.seller_change_requests disable trigger review_seller_change;
revoke all on public.seller_change_requests from public, anon, authenticated;
alter table public.seller_change_requests set schema private;
alter function public.review_seller_change() set schema private;
alter policy "Approved sellers rename themselves" on public.seller_applications
  rename to "Approved sellers edit business details";
alter policy "Submit own application" on public.seller_applications with check (
  user_id = (select auth.uid())
  and (select auth.jwt())->'amr' @> '[{"method":"password"}]'::jsonb
  and exists (select 1 from public.member_settings m where m.user_id = (select auth.uid())
    and nullif(trim(m.nickname),'') is not null and nullif(trim(m.bank),'') is not null
    and m.account_number is not null and nullif(trim(m.account_holder),'') is not null)
);

-- Accept both old and new registration forms until the app rollout completes.
alter table public.seller_applications alter column bank_name drop not null,
 alter column account_number drop not null, alter column account_holder drop not null;
