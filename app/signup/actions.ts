"use server";

import { randomBytes } from "node:crypto";
import { headers } from "next/headers";
import { signupAuth, stage } from "../../lib/auth/signup";
import { normalizedPhone, passwordPattern } from "../../lib/auth/validation";

export async function requestSignupEmail(address: string) {
  if (
    typeof address !== "string" ||
    address.length > 254 ||
    !/^\S+@\S+\.\S+$/.test(address)
  )
    return "invalid";
  const email = address.toLowerCase();
  const status = await stage(email);
  if (status === "registered") return "registered";
  const origin = (await headers()).get("origin");
  if (
    !origin ||
    ![
      "http://localhost:3000",
      "http://127.0.0.1:3000",
      "https://cafe-recipe-dong.vercel.app",
      "https://cafe-recipe-dongs-projects-ec016cdd.vercel.app",
    ].includes(origin)
  )
    return "unsupported";
  const emailRedirectTo = origin + "/signup/confirm";
  const auth = await signupAuth();
  // New and unconfirmed signups need a fresh PKCE verifier, including resends.
  const { error } =
    status === "pending"
      ? await auth.signInWithOtp({
          email,
          options: { shouldCreateUser: false, emailRedirectTo },
        })
      : await auth.signUp({
          email,
          password: randomBytes(24).toString("base64url") + "Aa1!",
          options: { emailRedirectTo },
        });
  if (error?.status === 429) return "limited";
  if (error) return "failed";
  await stage(email, true);
  return status === "pending" ? "resume" : "sent";
}
export async function verifiedSignupEmail() {
  const auth = await signupAuth();
  const {
    data: { user },
  } = await auth.getUser();
  if (!user?.email || !user.email_confirmed_at) return "";
  return (await stage(user.email)) === "pending" ? user.email : "";
}

export async function completeSignup(
  email: string,
  phone: string,
  name: string,
  password: string,
  agreed: boolean,
) {
  if (
    agreed !== true ||
    [email, phone, name, password].some((value) => typeof value !== "string") ||
    !passwordPattern.test(password) ||
    !name.trim() ||
    name.length > 100 ||
    !/^\d{8,11}$/.test(phone) ||
    !/^\+[1-9]\d{7,14}$/.test(normalizedPhone(phone))
  )
    return "invalid";
  const auth = await signupAuth();
  const {
    data: { user },
  } = await auth.getUser();
  if (
    !user?.email_confirmed_at ||
    user.email !== email ||
    (await stage(email)) !== "pending"
  )
    return "expired";
  const { error } = await auth.updateUser({
    password,
    data: {
      signup_agreement: {
        terms: "v1",
        collection: "v1",
        accepted_at: new Date().toISOString(),
      },
      full_name: name.trim(),
      contact_phone: normalizedPhone(phone),
    },
  });
  if (error) return "failed";
  await auth.signOut({ scope: "local" });
  return "complete";
}
