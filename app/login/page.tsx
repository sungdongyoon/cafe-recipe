import AuthForm from "../auth/form";
export const metadata = { title: "로그인 | Café Recipe" };
export default async function Page({ searchParams }: PageProps<"/login">) {
  return (
    <AuthForm
      mode="login"
      checkEmail={(await searchParams).email === "check"}
    />
  );
}
