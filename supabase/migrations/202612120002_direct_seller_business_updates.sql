-- Preserve legacy requests without allowing a later approval to overwrite current details.
alter table public.seller_change_requests
  add constraint retired_business_changes check (kind <> 'business' or status = 'rejected') not valid;

grant update (seller_type, company_name, representative, business_number)
  on public.seller_applications to authenticated;
