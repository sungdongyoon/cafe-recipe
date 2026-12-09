import type { NextRequest } from "next/server";
import { requestAuth } from "./lib/auth/request";
import { hasPasswordLogin, isMember } from "./lib/auth/config";
export async function proxy(request: NextRequest) {
  const { auth, finish } = requestAuth(request);
  if (
    request.nextUrl.pathname === "/" ||
    request.nextUrl.pathname === "/notices" ||
    request.nextUrl.pathname.startsWith("/products")
  ) {
    const { data } = await auth.getClaims();
    const claims = data?.claims;
    const headers = new Headers(request.headers);
    headers.set(
      "x-cafe-member-id",
      claims?.email && hasPasswordLogin(claims.amr) ? claims.sub : "",
    );
    return finish(undefined, headers);
  }
  const {
    data: { user },
  } = await auth.getUser();
  if (!isMember(user)) return finish("/login");
  const { data } = await auth.getClaims();
  if (!hasPasswordLogin(data?.claims.amr)) return finish("/signup");
  return finish();
}
export const config = {
  matcher: [
    "/",
    "/notices",
    "/products/:path*",
    "/seller/:path*",
    "/checkout/:path*",
  ],
};
