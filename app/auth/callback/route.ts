import type { NextRequest } from "next/server";
import { requestAuth } from "../../../lib/auth/request";
import { isMember } from "../../../lib/auth/config";
export async function GET(request: NextRequest) {
  const { auth, finish } = requestAuth(request);
  const code = request.nextUrl.searchParams.get("code");
  if (code) {
    const { data, error } = await auth.exchangeCodeForSession(code);
    if (!error && isMember(data.user)) return finish("/signup");
  }
  return finish("/login?email=check");
}
