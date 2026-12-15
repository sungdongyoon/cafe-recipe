import Recovery from "../auth/recovery";
export const metadata = { title: "비밀번호 찾기 | Café Recipe" };
export default function Page() {
  return <Recovery mode="password" />;
}
