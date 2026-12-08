import type { NextRequest } from "next/server";
import { requestAuth } from "./lib/auth/request";
import { hasPasswordLogin, isMember } from "./lib/auth/config";
export async function proxy(request: NextRequest) {
  const { auth, finish } = requestAuth(request);
  const {
    data: { user },
  } = await auth.getUser();
  if (!isMember(user)) return finish("/login");
  const { data } = await auth.getClaims();
  if (!hasPasswordLogin(data?.claims.amr)) return finish("/signup");
  return finish();
}
export const config = { matcher: ["/seller/:path*", "/checkout/:path*"] };
