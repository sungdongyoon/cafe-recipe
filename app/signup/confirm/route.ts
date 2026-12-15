import { NextRequest, NextResponse } from "next/server";
import { signupAuth, stage } from "../../../lib/auth/signup";

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const code = params.get("code");
  let verified = false;
  if (code) {
    const auth = await signupAuth();
    const flowId = params.get("sb_flow_id");
    const { data, error } = await auth.exchangeCodeForSession(
      code,
      flowId ? { flowId } : undefined,
    );
    if (!error && data.user?.email && data.user.email_confirmed_at) {
      verified = (await stage(data.user.email)) === "pending";
      if (!verified) await auth.signOut({ scope: "local" });
    }
  }
  return new NextResponse(null, {
    status: 303,
    headers: {
      Location: verified ? "/signup" : "/signup?verification=failed",
      "Cache-Control": "private, no-store",
      "Referrer-Policy": "no-referrer",
    },
  });
}
