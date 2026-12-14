alter table public.seller_products add column recipe_filename text check (char_length(recipe_filename) between 1 and 512);
grant insert(recipe_filename), update(recipe_filename) on public.seller_products to authenticated;
