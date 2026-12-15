import "server-only";
import { cookies } from "next/headers";
import { redirect, notFound } from "next/navigation";

import { authUrl, publicKey, hasPasswordLogin } from "../../lib/auth/config";

export async function adminAccess() {
  const { createServerClient } = await import("@supabase/ssr");
  const jar = await cookies();
  const db = createServerClient(authUrl, publicKey, {
    cookies: {
      getAll: () => jar.getAll(),
      setAll: () => {
        /* proxy refreshes cookies */
      },
    },
  });
  const {
    data: { user },
  } = await db.auth.getUser();
  if (!user?.email_confirmed_at) redirect("/login");
  const { data: token } = await db.auth.getClaims();
  if (token?.claims.sub !== user.id || !hasPasswordLogin(token.claims.amr))
    redirect("/login");
  const { data, error } = await db
    .from("admin_users")
    .select("role")
    .eq("user_id", user.id)
    .maybeSingle();
  if (error || data?.role !== "super_admin") notFound();
  return {
    db,
    verified: token.claims.aal === "aal2",
    factor: user.factors?.find(
      (f) => f.factor_type === "totp" && f.status === "verified",
    )?.id,
  };
}
