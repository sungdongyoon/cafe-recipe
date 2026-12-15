import { cookies } from "next/headers";
import { resetCookie } from "../../lib/auth/recovery";
import Recovery from "../auth/recovery";
export const metadata = { title: "새 비밀번호 설정 | Café Recipe" };
export default async function Page() {
  return (
    <Recovery mode={(await cookies()).has(resetCookie) ? "reset" : "expired"} />
  );
}
