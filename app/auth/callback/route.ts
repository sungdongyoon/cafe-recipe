import { resetCookie, recoveryProof } from "../../../lib/auth/recovery";
import type { NextRequest } from "next/server";
import { requestAuth } from "../../../lib/auth/request";
import { isMember } from "../../../lib/auth/config";
export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const { auth, finish } = requestAuth(request);
  if (code) {
    const flowId = request.nextUrl.searchParams.get("sb_flow_id");
    const { data, error } = await auth.exchangeCodeForSession(
      code,
      flowId ? { flowId } : undefined,
    );
    if (
      !error &&
      "redirectType" in data &&
      data.redirectType === "recovery" &&
      data.session &&
      isMember(data.user)
    ) {
      const response = finish("/reset-password");
      // Stay on the host that received the PKCE session cookies.
      response.headers.set("Location", "/reset-password");
      response.cookies.set(
        resetCookie,
        recoveryProof(data.session.access_token),
        {
          httpOnly: true,
          sameSite: "lax",
          secure: request.nextUrl.protocol === "https:",
          maxAge: 900,
          path: "/",
        },
      );
      return response;
    }
    if (!error && isMember(data.user))
      return finish(
        request.nextUrl.searchParams.get("change") === "email"
          ? "/mypage"
          : "/signup",
      );
  }
  return finish("/login?email=check");
}
