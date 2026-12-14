import type { NextRequest } from "next/server";
import { requestAuth } from "../../../lib/auth/request";
import { isMember } from "../../../lib/auth/config";
export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const { auth, finish } = requestAuth(request);
  if (code) {
    const { data, error } = await auth.exchangeCodeForSession(code);
    if (!error && isMember(data.user))
      return finish(
        request.nextUrl.searchParams.get("change") === "email"
          ? "/mypage"
          : "/signup",
      );
  }
  return finish("/login?email=check");
}
