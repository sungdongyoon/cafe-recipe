import type { NextRequest } from "next/server";
import { requestAuth } from "./lib/auth/request";
import { hasPasswordLogin, isMember } from "./lib/auth/config";
export async function proxy(request: NextRequest) {
  const { client, auth, finish } = requestAuth(request);
  if (
    (process.env.NODE_ENV === "development" &&
      request.nextUrl.pathname === "/checkout/result" &&
      request.nextUrl.searchParams.has("preview") &&
      !request.nextUrl.searchParams.has("paymentKey")) ||
    request.nextUrl.pathname === "/" ||
    request.nextUrl.pathname === "/policies" ||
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
  if (!user || !isMember(user)) return finish("/login");
  const { data } = await auth.getClaims();
  if (!hasPasswordLogin(data?.claims.amr)) return finish("/signup");
  if (
    request.nextUrl.pathname === "/admin" ||
    request.nextUrl.pathname.startsWith("/admin/")
  ) {
    const { data: admin } = await client
      .from("admin_users")
      .select("role")
      .eq("user_id", user.id)
      .maybeSingle();
    if (admin?.role !== "super_admin") return finish("/mypage");
  }
  if (
    (request.nextUrl.pathname === "/seller/edit" ||
      request.nextUrl.pathname.startsWith("/seller/products/")) &&
    user
  ) {
    const { data: seller } = await client
      .from("seller_applications")
      .select("status")
      .eq("user_id", user.id)
      .maybeSingle();
    if (seller?.status !== "approved") return finish("/seller");
  }
  const headers = new Headers(request.headers);
  headers.set("x-cafe-member-id", user.id);
  return finish(undefined, headers);
}
export const config = {
  matcher: [
    "/",
    "/policies",
    "/notices",
    "/products/:path*",
    "/seller/:path*",
    "/mypage/:path*",
    "/admin/:path*",
    "/checkout/:path*",
  ],
};
