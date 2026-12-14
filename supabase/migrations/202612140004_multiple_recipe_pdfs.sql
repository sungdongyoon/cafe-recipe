alter table public.seller_products
  add column extra_pdfs jsonb not null default '[]'::jsonb
  check (jsonb_typeof(extra_pdfs) = 'array');
grant insert(extra_pdfs), update(extra_pdfs) on public.seller_products to authenticated;

-- Run with the caller's own storage permissions. The first PDF is checked by the existing policies.
create function public.validate_extra_pdfs() returns trigger
language plpgsql set search_path='' as $$
begin
  if exists (
    select 1 from jsonb_array_elements(new.extra_pdfs) f
    where jsonb_typeof(f->'name') is distinct from 'string'
       or char_length(f->>'name') not between 1 and 512
       or f->>'path' = new.recipe_path
       or not exists (
         select 1 from storage.objects o where o.bucket_id='recipe-pdfs'
           and o.owner_id=new.seller_id::text and o.name=f->>'path'
           and (o.metadata->>'size')::bigint>0
       )
  ) or exists (
    select 1 from jsonb_array_elements(new.extra_pdfs) f
    group by f->>'path' having count(*)>1
  ) then
    raise exception 'Invalid recipe PDF attachment';
  end if;
  return new;
end $$;
revoke all on function public.validate_extra_pdfs() from public,anon,authenticated;
create trigger validate_extra_pdfs before insert or update of extra_pdfs,recipe_path
on public.seller_products for each row execute function public.validate_extra_pdfs();

create policy "Protect attached additional PDFs" on storage.objects as restrictive for delete to authenticated
using (bucket_id <> 'recipe-pdfs' or not exists (
  select 1 from public.seller_products p
  where p.extra_pdfs @> jsonb_build_array(jsonb_build_object('path',objects.name))
));
