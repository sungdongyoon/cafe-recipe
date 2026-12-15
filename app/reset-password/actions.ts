"use server";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { authUrl, publicKey } from "../../lib/auth/config";
import { resetCookie, recoveryProof } from "../../lib/auth/recovery";
import { passwordPattern } from "../../lib/auth/validation";

export async function changePassword(password: string) {
  if (typeof password !== "string" || !passwordPattern.test(password))
    return "invalid";
  const jar = await cookies();
  const proof = jar.get(resetCookie)?.value;
  if (!proof) return "expired";
  const { auth } = createServerClient(authUrl, publicKey, {
    cookies: {
      getAll: () => jar.getAll(),
      setAll: (changes) =>
        changes.forEach(({ name, value, options }) =>
          jar.set(name, value, options),
        ),
    },
  });
  const {
    data: { session },
  } = await auth.getSession();
  if (!session || recoveryProof(session.access_token) !== proof)
    return "expired";
  const { error } = await auth.updateUser({ password });
  if (error) return error.code === "same_password" ? "same" : "failed";
  jar.delete(resetCookie);
  await auth.signOut({ scope: "local" });
  return "saved";
}
