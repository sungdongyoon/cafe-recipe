import "server-only";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { authUrl, publicKey } from "./config";
// The signup proof is isolated from the application's login cookies.
export async function signupAuth() {
  const jar = await cookies();
  return createServerClient(authUrl, publicKey, {
    cookieOptions: { name: "cafe-signup", path: "/signup" },
    cookies: {
      getAll: () =>
        jar
          .getAll()
          .filter(
            (c) =>
              c.name === "cafe-signup" ||
              c.name.startsWith("cafe-signup.") ||
              c.name.startsWith("cafe-signup-"),
          ),
      setAll: (changes) => {
        for (const { name, value, options } of changes)
          jar.set(name, value, {
            ...options,
            httpOnly: true,
            sameSite: "lax",
            path: "/signup",
            maxAge: value ? 900 : 0,
          });
      },
    },
  }).auth;
}
export async function stage(email: string, reserve = false) {
  const client = createClient(authUrl, process.env.SUPABASE_SECRET_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await client.rpc("signup_stage", {
    address: email,
    reserve,
  });
  if (error || !["new", "unconfirmed", "pending", "registered"].includes(data))
    throw Error("Could not check registration");
  return data as "new" | "unconfirmed" | "pending" | "registered";
}
