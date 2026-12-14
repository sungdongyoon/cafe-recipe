create table public.bookmarks (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  product_id uuid not null references public.seller_products(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, product_id)
);
create index bookmarks_product_idx on public.bookmarks(product_id);
alter table public.bookmarks enable row level security;
revoke all on public.bookmarks from public, anon, authenticated;
grant select, insert(user_id, product_id), delete on public.bookmarks to authenticated;
create policy read_own_bookmarks on public.bookmarks for select to authenticated
  using (user_id = (select auth.uid()));
create policy save_own_bookmarks on public.bookmarks for insert to authenticated
  with check (user_id = (select auth.uid()) and exists (
    select 1 from public.product_catalog p where p.id = product_id
  ));
create policy remove_own_bookmarks on public.bookmarks for delete to authenticated
  using (user_id = (select auth.uid()));

create table public.notices (
  id bigint generated always as identity primary key,
  title_ko text not null check (trim(title_ko) <> ''),
  body_ko text not null check (trim(body_ko) <> ''),
  title_en text,
  body_en text,
  pinned boolean not null default false,
  published_at timestamptz default now()
);
alter table public.notices enable row level security;
revoke all on public.notices from public, anon, authenticated;
grant select on public.notices to anon, authenticated;
create policy read_published_notices on public.notices for select to anon, authenticated
  using (published_at <= now());

insert into public.notices (title_ko, title_en, body_ko, body_en, pinned, published_at) values
  ('언어 설정 안내', 'Choosing your display language', '상단 메뉴에서 언어를 선택하면 한국어 또는 영어로 페이지를 볼 수 있습니다.', 'Use the language menu in the header to view the page in Korean or English.', false, '2026-12-08 00:00:00+09'),
  ('회원가입 이메일 인증 안내', 'Verifying your email', '회원가입 화면에서 인증 메일을 요청한 뒤, 받은 메일의 링크를 열어 이메일 주소를 인증해 주세요.', 'Request a verification email from the sign-up page, then follow the link to verify your address.', false, '2026-12-08 00:00:00+09'),
  ('보관함 이용 안내', 'Saving products to your collection', '로그인 후 상품 상세에서 보관함에 저장하면 다른 기기에서도 같은 계정으로 확인할 수 있습니다.', 'Save a product while signed in to view it on any device using the same account.', false, '2026-12-09 00:00:00+09'),
  ('상품 사진 및 영상 보기', 'Viewing product photos and videos', '상품 상세 페이지에서 썸네일을 선택하면 사진을 확대하거나 영상을 재생할 수 있습니다.', 'Select a thumbnail on a product page to enlarge a photo or play a video.', false, '2026-12-09 00:00:00+09'),
  ('판매자 등록 안내', 'Seller registration guide', '내 정보에서 닉네임과 계좌를 등록한 뒤 판매 관리에서 판매자 등록을 신청하세요.', 'Add your nickname and bank account in My info, then apply under Sales management.', true, '2026-12-10 00:00:00+09'),
  ('카페 레시피 오픈 안내', 'Welcome to Café Recipe', '음료와 디저트 레시피를 한곳에서 만나보세요. 상품 목록에서 카테고리를 선택하면 원하는 상품을 둘러볼 수 있습니다.', 'Discover drinks and dessert recipes in one place. Choose a category in the catalog to explore its products.', true, '2026-12-10 00:00:00+09');
