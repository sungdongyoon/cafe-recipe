# Cafe Recipe

카페 운영자와 레시피 개발자를 위한 레시피 거래 플랫폼입니다.

카페 메뉴를 개발하며 쌓은 노하우를 하나의 상품으로 판매하고, 새로운 메뉴가 필요한 사람은 원하는 레시피를 구매할 수 있습니다.

개인 카페를 운영하거나 창업을 준비하는 사람은 다양한 레시피를 통해 메뉴 개발에 필요한 시간과 비용을 줄이고, 자신만의 레시피를 보유한 사람은 이를 통해 추가적인 수익을 창출할 수 있습니다.

[서비스 바로가기](https://cafe-recipe-dong.vercel.app/)

## 서비스 소개

### 판매 카테고리

| 카테고리 | 설명                                 |
| -------- | ------------------------------------ |
| 음료     | 커피, 라떼, 에이드, 시그니처 음료 등 |
| 원두     | 원두 블렌딩, 로스팅, 추출 레시피 등  |
| 디저트   | 케이크, 쿠키, 베이커리 등            |

### 구매자

- 카테고리별로 다양한 레시피를 탐색할 수 있습니다.
- 관심 있는 레시피를 보관함에 저장할 수 있습니다.
- 상품 설명과 사진, 영상을 확인한 후 구매할 수 있습니다.
- 구매한 레시피는 구매목록에서 PDF로 열람하거나 다운로드할 수 있습니다.

### 판매자

- 기존 회원 계정으로 판매자 등록을 신청할 수 있습니다.
- 자신만의 레시피를 PDF 파일로 등록하고 판매 가격을 설정할 수 있습니다.
- 사진과 영상을 활용하여 상품을 소개할 수 있습니다.
- 판매 관리 페이지에서 등록한 상품과 정산 정보를 관리할 수 있습니다.

## 기술 스택

| 구분            | 기술                         |
| --------------- | ---------------------------- |
| Framework       | Next.js 16, React 19         |
| Language        | TypeScript                   |
| Styling         | Tailwind CSS, Wanted Montage |
| Backend         | Supabase                     |
| Payment         | Toss Payments                |
| Deployment      | Vercel                       |
| Package Manager | pnpm                         |

## 로컬 실행

### 요구 사항

- Node.js 20.9 이상
- pnpm 10

### 설치

```bash
git clone https://github.com/sungdongyoon/cafe-recipe.git
cd cafe-recipe
pnpm install
```

### 환경변수 설정

```bash
cp .env.example .env.local
```

`.env.local`에 Supabase와 토스페이먼츠에서 발급받은 키를 입력합니다.

Supabase 데이터베이스 설정은 [설정 가이드](./supabase/README.md)를 참고하세요.

### 실행

```bash
pnpm dev
```

[http://localhost:3000](http://localhost:3000)에서 확인할 수 있습니다.
