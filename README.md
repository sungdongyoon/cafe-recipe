This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

## Supabase 인증 설정

로컬에서는 `.env.example`을 `.env.local`로 복사하고 프로젝트 URL과 publishable key를 입력합니다. 이메일 인증을 켜고, Auth URL Configuration의 Redirect URLs에 사용하는 개발 주소의 `/auth/callback`을 등록합니다. 예를 들어 `http://localhost:3000/auth/callback`입니다. 배포 시 배포 도메인의 콜백도 등록합니다.

회원가입에는 이메일, 휴대폰 번호, 이름, 비밀번호가 필요합니다. 상품 조회는 비회원에게 공개합니다. 판매자 영역과 결제는 로그인한 회원만 접근합니다. 상품 등록 시 판매자 등록 여부는 별도로 검증해야 합니다. 이름과 연락처는 Supabase Auth 사용자 메타데이터의 `full_name`, `contact_phone`에 저장합니다.
