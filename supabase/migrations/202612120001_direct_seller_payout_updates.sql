-- Existing payout requests remain as history. A legacy approval must not overwrite a directly saved account.
alter table public.seller_change_requests
  add constraint business_changes_only check (kind = 'business' or status = 'rejected') not valid;

grant update (bank_name, account_number, account_holder)
  on public.seller_applications to authenticated;
