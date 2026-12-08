import AuthForm from "../auth/form";
export const metadata = { title: "회원가입 | Café Recipe" };
export default function Page() {
  return <AuthForm mode="signup" />;
}
